"""桌宠大脑：把 wo-agent 的循环包成「一句话进、几句结论出」的一轮。

只读工具面（read / grep / glob）+ 每轮预取的工作区事实；写工具不在工具表里。
发起只能来自宠物对话卡，钩子事件只当上下文。
"""

from __future__ import annotations

import asyncio
import json
import os
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path

from agent import AgentOptions, ReactLoopAgent
from compose import compose
from llm.deepseek import DeepSeekConfig, DeepSeekProvider
from llm.types import FinishChunk, ReasoningDelta, TextDelta, ToolCallDelta
from session import JsonlSessionStore, Session, sum_usage
from system_prompt import PromptSection, SystemPromptCapability
from tools import ToolDefinition, ToolExecutor, ToolResult
from workspace import WorkspacePaths, WorkspaceStore
from workspace.search import LocalRipgrepRunner
from workspace.tools import make_glob_tool, make_grep_tool, make_read_tool

from prefetch import conversation_context, prefetch_facts

PROVIDER = "deepseek"
MODEL = "deepseek-v4-flash"

# 每轮硬上限：触到任一即停，且不自动重试。
MAX_TOOL_CALLS = 20
TURN_WALL_CLOCK_S = 90.0

# 一句说完的标点；句子最长到这里就强制切断。
# 与渲染页的 renderer/sentence.js 是同一套规则，两端跑
# tests/sentence-cases.json 的同一张用例表；改规则先改那里。
SENTENCE_ENDERS = "。！？；!?;\n"
MAX_SENTENCE_CHARS = 80

PERSONA = (
    "你是桌宠，住在屏幕角落。"
    "回答像一个安静的同伴：先给结论，最多三句话，不要贴代码块、不要贴命令输出、不要列长清单。"
    "需要证据时说「我看了 N 个文件」这种量级，不要说文件名清单。"
    "你看不到的东西就说看不到，不要猜。"
)


class SentenceBuffer:
    """把模型的流式碎片攒成整句；渲染页只负责按句追加。"""

    def __init__(self) -> None:
        self._buf = ""

    def push(self, text: str) -> list[str]:
        self._buf += text
        out: list[str] = []
        while True:
            cut = self._next_cut()
            if cut <= 0:
                break
            sentence = _plain(self._buf[:cut])
            self._buf = self._buf[cut:]
            if sentence:
                out.append(sentence)
        return out

    def flush(self) -> list[str]:
        rest = _plain(self._buf)
        self._buf = ""
        return [rest] if rest else []

    def _next_cut(self) -> int:
        # 句号 `.` 故意不在 SENTENCE_ENDERS 里：它会撞上小数、版本号、e.g.。
        for index, char in enumerate(self._buf):
            if char in SENTENCE_ENDERS:
                return index + 1
        if len(self._buf) >= MAX_SENTENCE_CHARS:
            return MAX_SENTENCE_CHARS
        return 0


@dataclass
class TurnRequest:
    text: str
    workspace: str | None = None
    sessions: list[dict] = field(default_factory=list)


def _plain(text: str) -> str:
    """宠物说人话：去掉行内代码与加粗标记，不留 markdown 痕迹。"""
    return text.strip().replace("`", "").replace("**", "")


def tool_label(name: str, arguments: str) -> str:
    """给一次工具调用起一行人话标签；参数只取一个短片段。"""
    args: dict = {}
    try:
        parsed = json.loads(arguments) if arguments else {}
        if isinstance(parsed, dict):
            args = parsed
    except json.JSONDecodeError:
        pass

    def tail(value) -> str:
        if not isinstance(value, str) or not value:
            return ""
        return Path(value.replace("\\", "/")).name

    if name == "read":
        return f"在读 {tail(args.get('file_path')) or '文件'}"
    if name == "grep":
        pattern = args.get("pattern")
        return f"在查 {pattern}" if isinstance(pattern, str) and pattern else "在搜内容"
    if name == "glob":
        pattern = args.get("pattern")
        return f"在找 {pattern}" if isinstance(pattern, str) and pattern else "在找文件"
    return f"在用 {name}"


class ReadOnlyCapability:
    """只注册 read / grep / glob。写工具根本不在工具表里。"""

    def __init__(self, root: Path, rg_path: Path | None) -> None:
        self._paths = WorkspacePaths(root)
        self._store = WorkspaceStore(self._paths)
        self._rg = rg_path
        self._runner = LocalRipgrepRunner(rg_path) if rg_path else None

    @property
    def root(self) -> Path:
        return self._paths.root

    def mount(self, ctx) -> None:
        ctx.tools.register(make_read_tool(self._store))
        if self._runner is not None:
            ctx.tools.register(make_grep_tool(self._paths, self._runner))
            ctx.tools.register(make_glob_tool(self._paths, self._runner))
        text = (
            f"工作区根目录：{self._paths.root.as_posix()}。"
            "你只有 read / grep / glob 三把只读工具；没有写入、没有 bash。"
            "需要 git 状态这类事实时，看系统提示词里的「工作区事实」，不要尝试运行命令。"
        )
        ctx.system_prompt.section(PromptSection(name="pet:workspace", order=110, text=text))


class CountingTools:
    """包一层 ToolExecutor：数调用、发一行标签、超限即停。"""

    def __init__(self, inner: ToolExecutor, on_tool: Callable[[str], None], on_limit: Callable[[str], None]) -> None:
        self._inner = inner
        self._on_tool = on_tool
        self._on_limit = on_limit
        self.calls = 0

    def schemas(self):
        return self._inner.schemas()

    async def execute(self, name: str, arguments: str, cancel=None) -> ToolResult:
        self.calls += 1
        if self.calls > MAX_TOOL_CALLS:
            self._on_limit("tool-limit")
            return ToolResult(content=[], is_error=True)
        self._on_tool(tool_label(name, arguments))
        return await self._inner.execute(name, arguments, cancel=cancel)


class Brain:
    """一条对话线程：一个 Session、一个循环、一个落盘目录。"""

    def __init__(
        self,
        workspace: Path,
        sessions_dir: Path,
        *,
        api_key: str | None = None,
        model: str = MODEL,
        provider=None,
    ) -> None:
        self._api_key = api_key
        self._model = model
        self._injected_provider = provider
        self._sessions_dir = sessions_dir
        self._store = JsonlSessionStore(sessions_dir)
        self._session = self._resume()
        self._workspace = workspace.resolve()
        self._rg_path = _resolve_rg()
        self._context = ""
        self._lock = asyncio.Lock()
        self._cancel_requested = False
        self._abort_reason: str | None = None
        self._build()

    # ---------- 组装 ----------

    def _resume(self) -> Session:
        ids = self._store.list()
        if ids:
            loaded = self._store.load(ids[0])
            if loaded is not None:
                return loaded
        return Session()

    @property
    def workspace(self) -> Path:
        return self._workspace

    @property
    def session(self) -> Session:
        return self._session

    def _build(self) -> None:
        missing = self._api_key is None and self._injected_provider is None
        self._provider = None
        self._agent = None
        self._tools = None
        if missing:
            return

        provider = self._injected_provider or DeepSeekProvider(
            DeepSeekConfig(api_key=self._api_key, base_url="https://api.deepseek.com", model=self._model)
        )
        ctx = compose(
            SystemPromptCapability(persona=PERSONA),
            ReadOnlyCapability(self._workspace, self._rg_path),
            _ContextCapability(lambda: self._context),
        )
        self._tools = CountingTools(ctx.tools, self._emit_tool, self._request_limit)
        self._provider = provider
        self._agent = ReactLoopAgent(
            self._session,
            provider,
            AgentOptions(provider=PROVIDER, model=self._model, max_tokens=1024, retry_backoff_s=0.5),
            self._tools,
            system_prompt=ctx.system_prompt,
            on_chunk=self._on_chunk,
        )

    def _retarget(self, workspace: Path) -> None:
        """换工作区：重建工具与提示词，沿用同一个 Session。

        ``ReactLoopAgent.session`` 是只读属性，所以换绑靠重建 agent——
        ``_build()`` 会用当前的 ``self._session`` 造一个新的。
        """
        resolved = workspace.resolve()
        if os.path.normcase(str(resolved)) == os.path.normcase(str(self._workspace)):
            return
        self._workspace = resolved
        self._build()

    # ---------- 一轮 ----------

    async def run_turn(self, request: TurnRequest, emit: Callable[[str, dict], None]) -> None:
        if self._agent is None:
            emit("error", {"code": "auth", "message": "没有可用的模型凭据：请设置 DEEPSEEK_API_KEY"})
            return

        async with self._lock:
            # 准备阶段的任何异常也要变成一条可见的 error + done：
            # 否则流里一帧都没有，界面只会停在「在想…」。
            self._reset_turn_state()
            self._emit = emit
            deadline = None
            try:
                if request.workspace:
                    self._retarget(Path(request.workspace))
                self._prepare_context(request)
                emit("status", {"kind": "thinking"})
                deadline = asyncio.get_running_loop().call_later(
                    TURN_WALL_CLOCK_S, self._request_limit, "time-limit"
                )
                await self._agent.followup(request.text)
            except Exception as error:  # noqa: BLE001 — 服务层把一切失败变成一条 error 事件
                emit("error", {"code": "internal", "message": f"{type(error).__name__}: {error}"})
            finally:
                if deadline is not None:
                    deadline.cancel()
                for sentence in self._buffer.flush():
                    emit("sentence", {"text": sentence, "index": self._next_index()})
                emit("done", {
                    "reason": self._done_reason(),
                    "usage": self._usage(),
                    # 本轮一共说了几句。渲染页按它折叠，不必自己再数一遍——
                    # 两边数句规则万一不同步，也不会再出现「展开」永不出现。
                    "sentences": self._sentence_index,
                })
                self._emit = None
                self._save()

    def _prepare_context(self, request: TurnRequest) -> None:
        facts = prefetch_facts(self._workspace)
        sessions = conversation_context(request.sessions)
        self._context = "\n".join(part for part in (facts, sessions) if part)

    def _reset_turn_state(self) -> None:
        # 工具调用的预算是每轮的。CountingTools.calls 是 Brain 实例上的字段，
        # 这里不清零，它就成了整条线程的累计上限——聊过几轮之后，一句没调工具
        # 的话也会被判「太长」。验证在 docs/workflow/formal/pet-turn/。
        if self._tools is not None:
            self._tools.calls = 0
        self._buffer = SentenceBuffer()
        self._sentence_index = 0
        self._cancel_requested = False
        self._abort_reason = None

    def _next_index(self) -> int:
        self._sentence_index += 1
        return self._sentence_index - 1

    def _done_reason(self) -> str:
        if self._abort_reason in ("tool-limit", "time-limit"):
            return "limit"
        if self._abort_reason is not None or self._cancel_requested:
            return "aborted"
        return "stop"

    def _usage(self) -> dict | None:
        try:
            total = sum_usage(self._session)
        except Exception:  # noqa: BLE001 — 用量是附加信息，取不到就不给
            return None
        return {"input": total.input, "output": total.output}

    def _save(self) -> None:
        # save 是同步整文件重写；放到线程里，别卡住事件循环。
        try:
            asyncio.get_running_loop().run_in_executor(None, self._store.save, self._session)
        except RuntimeError:
            self._store.save(self._session)

    # ---------- 流 ----------

    def _on_chunk(self, chunk) -> None:
        if isinstance(chunk, TextDelta):
            for sentence in self._buffer.push(chunk.text):
                self._emit("sentence", {"text": sentence, "index": self._next_index()})
        elif isinstance(chunk, ReasoningDelta):
            return
        elif isinstance(chunk, ToolCallDelta):
            return
        elif isinstance(chunk, FinishChunk) and chunk.reason.kind == "error":
            failure = chunk.reason.failure
            self._emit(
                "error",
                {
                    "code": (failure.code.lower() if failure and failure.code else "internal"),
                    "message": failure.message if failure else "模型请求失败",
                },
            )

    def _emit_tool(self, label: str) -> None:
        self._emit("status", {"kind": "tool", "label": label})

    def _request_limit(self, reason: str) -> None:
        self._abort_reason = reason
        if self._agent is not None:
            self._agent.cancel(reason)

    # ---------- 控制 ----------

    def request_cancel(self) -> None:
        self._cancel_requested = True
        if self._agent is not None:
            self._agent.cancel("user")

    async def reset(self) -> str:
        # 先同步取消当前轮（下一次 await 就会停），再等锁——run_turn 的收尾
        # 落盘跑完才换 session，否则它会把新会话当成那一轮的结果存下去。
        self.request_cancel()
        async with self._lock:
            self._session = Session()
            # 新 Session 要重新绑到 agent 上；agent 的 session 只读，重造一个。
            self._build()
            self._save()
            return self._session.id

    def thread_messages(self) -> list[dict]:
        """回放给人看的历史：只取用户与助手消息，跳过工具与分片。"""
        rows: list[dict] = []
        for message in self._session.derive_messages():
            role = getattr(message, "role", None)
            if role not in ("user", "assistant"):
                continue
            text = _message_text(message)
            if text:
                rows.append({"role": role, "text": text, "ts": None})
        return rows[-40:]

    def ready(self) -> tuple[bool, str]:
        if self._agent is None:
            return False, "缺少模型凭据"
        return True, ""
class _ContextCapability:
    """每轮刷新的系统提示段落：预取事实 + Claude Code 会话摘要。"""

    def __init__(self, get_text: Callable[[], str]) -> None:
        self._get_text = get_text

    def mount(self, ctx) -> None:
        ctx.system_prompt.section(PromptSection(name="pet:context", order=120, text=self._get_text))


def _message_text(message) -> str:
    """只取正文块；思考过程（reasoning）不进对话卡。"""
    content = getattr(message, "content", None)
    if content is None:
        return ""
    parts: list[str] = []
    for block in content:
        if getattr(block, "type", None) != "text":
            continue
        text = getattr(block, "text", None)
        if isinstance(text, str):
            parts.append(text)
    return "".join(parts).strip()


def _resolve_rg():
    import shutil

    found = shutil.which("rg")
    return Path(found) if found else None


def make_api_key() -> str | None:
    """从环境变量读密钥；两个都试，谁先有就用谁。"""
    import os

    for name in ("UTAGENT_API_KEY", "DEEPSEEK_API_KEY"):
        value = os.environ.get(name)
        if value:
            return value
    return None


__all__ = ["Brain", "TurnRequest", "SentenceBuffer", "tool_label", "make_api_key", "MAX_TOOL_CALLS"]
