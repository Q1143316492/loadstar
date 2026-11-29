"""大脑的纯逻辑：切句、工具标签、预取与上下文、一轮的完整流。

用 fake provider，不碰网络、不需要 key。
"""

from __future__ import annotations

import asyncio
import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from brain import MAX_TOOL_CALLS, Brain, SentenceBuffer, TurnRequest, tool_label  # noqa: E402
from llm.types import (  # noqa: E402
    BlockStart,
    FinishChunk,
    FinishReason,
    TextDelta,
)
from prefetch import conversation_context, prefetch_facts  # noqa: E402


class FakeProvider:
    def __init__(self, responses):
        self._responses = list(responses)
        self.calls = 0
        self.requests = []

    async def stream(self, request, signal=None):
        self.requests.append(request)
        chunks = self._responses[min(self.calls, len(self._responses) - 1)]
        self.calls += 1
        for chunk in chunks:
            yield chunk


def text_response(*parts: str):
    return [
        BlockStart(index=0, block_type="text"),
        *[TextDelta(index=0, text=part) for part in parts],
        FinishChunk(reason=FinishReason(kind="stop")),
    ]


def tool_response(name: str, arguments: str):
    from llm.types import ToolCallDelta

    return [
        BlockStart(index=0, block_type="tool-call"),
        ToolCallDelta(index=0, id="c1", name=name, arguments_delta=arguments),
        FinishChunk(reason=FinishReason(kind="tool-calls")),
    ]


# ---------- 切句 ----------


def test_sentence_buffer_splits_on_end_punctuation():
    buf = SentenceBuffer()
    assert buf.push("你好。世界") == ["你好。"]
    assert buf.push("很大！") == ["世界很大！"]
    assert buf.flush() == []


def test_sentence_buffer_flushes_tail():
    buf = SentenceBuffer()
    assert buf.push("没有标点的尾巴") == []
    assert buf.flush() == ["没有标点的尾巴"]


def test_sentence_buffer_forces_cut_on_length():
    buf = SentenceBuffer()
    out = buf.push("字" * 100)
    assert len(out) == 1 and len(out[0]) == 80


def test_sentence_buffer_keeps_newlines():
    buf = SentenceBuffer()
    assert buf.push("第一行\n第二行\n") == ["第一行", "第二行"]


def test_sentence_buffer_does_not_split_decimals():
    buf = SentenceBuffer()
    assert buf.push("版本 1.2 还行。") == ["版本 1.2 还行。"]


# ---------- 工具标签 ----------


def test_tool_labels():
    assert tool_label("read", '{"file_path":"docs/a.md"}') == "在读 a.md"
    assert tool_label("grep", '{"pattern":"TODO"}') == "在查 TODO"
    assert tool_label("glob", '{"pattern":"**/*.py"}') == "在找 **/*.py"
    assert tool_label("something", "{}") == "在用 something"


# ---------- 预取 ----------


def test_prefetch_reports_non_git_directory(tmp_path):
    text = prefetch_facts(tmp_path)
    assert "不是 git 仓库" in text


def test_prefetch_reports_missing_directory(tmp_path):
    text = prefetch_facts(tmp_path / "nope")
    assert "目录不存在" in text


def test_conversation_context_skips_stale_sessions():
    import time

    now = time.time() * 1000
    fresh = {"title": "改对话卡", "state": "working", "lastEventTs": now}
    stale = {"title": "旧会话", "state": "idle", "lastEventTs": 0}
    text = conversation_context([fresh, stale], now_ms=now)
    assert "改对话卡" in text
    assert "旧会话" not in text


def test_conversation_context_falls_back_to_dir_name():
    import time

    now = time.time() * 1000
    text = conversation_context(
        [{"title": None, "state": "idle", "cwd": "D:/work/lodestar", "lastEventTs": now}], now_ms=now
    )
    assert "lodestar" in text


# ---------- 一轮 ----------


def _make_brain(tmp_path, responses):
    workspace = tmp_path / "ws"
    workspace.mkdir()
    (workspace / "a.txt").write_text("hello\n", encoding="utf-8")
    provider = FakeProvider(responses)
    return Brain(workspace, tmp_path / "sessions", provider=provider), provider


def test_turn_streams_sentences_and_done(tmp_path):
    brain, _ = _make_brain(tmp_path, [text_response("你在改确认。", "有 3 个文件没提交。", "继续吗？")])
    events: list[tuple[str, dict]] = []

    asyncio.run(brain.run_turn(TurnRequest(text="看看工作区"), lambda name, data: events.append((name, data))))

    names = [name for name, _ in events]
    assert names[0] == "status" and events[0][1]["kind"] == "thinking"
    sentences = [data["text"] for name, data in events if name == "sentence"]
    assert sentences == ["你在改确认。", "有 3 个文件没提交。", "继续吗？"]
    assert [data["index"] for name, data in events if name == "sentence"] == [0, 1, 2]
    assert names[-1] == "done"
    assert events[-1][1]["reason"] == "stop"


def test_turn_without_end_punctuation_flushes_on_done(tmp_path):
    brain, _ = _make_brain(tmp_path, [text_response("没有标点的回答")])
    events: list[tuple[str, dict]] = []
    asyncio.run(brain.run_turn(TurnRequest(text="hi"), lambda name, data: events.append((name, data))))
    sentences = [data["text"] for name, data in events if name == "sentence"]
    assert sentences == ["没有标点的回答"]


def test_tool_turn_emits_label_and_reads_file(tmp_path):
    brain, provider = _make_brain(
        tmp_path,
        [
            tool_response("read", '{"file_path":"a.txt"}'),
            text_response("看过了。"),
        ],
    )
    events: list[tuple[str, dict]] = []
    asyncio.run(brain.run_turn(TurnRequest(text="读一下 a.txt"), lambda name, data: events.append((name, data))))

    tool_events = [data for name, data in events if name == "status" and data.get("kind") == "tool"]
    assert tool_events and tool_events[0]["label"] == "在读 a.txt"
    assert events[-1][1]["reason"] == "stop"
    # 第二次请求里应当能看到工具结果
    assert len(provider.requests) == 2


def test_turn_reports_auth_when_no_provider(tmp_path):
    brain = Brain(tmp_path, tmp_path / "sessions", api_key=None)
    events: list[tuple[str, dict]] = []
    asyncio.run(brain.run_turn(TurnRequest(text="hi"), lambda name, data: events.append((name, data))))
    assert events == [("error", {"code": "auth", "message": "没有可用的模型凭据：请设置 DEEPSEEK_API_KEY"})]


def test_tool_limit_is_reported_as_limit(tmp_path):
    brain, _ = _make_brain(
        tmp_path,
        [tool_response("read", '{"file_path":"a.txt"}')] * (MAX_TOOL_CALLS + 3),
    )
    events: list[tuple[str, dict]] = []
    asyncio.run(brain.run_turn(TurnRequest(text="读文件直到上限"), lambda name, data: events.append((name, data))))
    assert events[-1][0] == "done"
    assert events[-1][1]["reason"] == "limit"


def test_session_is_saved_and_thread_replays(tmp_path):
    brain, _ = _make_brain(tmp_path, [text_response("记下了。")])
    asyncio.run(brain.run_turn(TurnRequest(text="记住这句"), lambda *_: None))
    assert any((tmp_path / "sessions").glob("*.jsonl"))
    rows = brain.thread_messages()
    assert rows[0]["role"] == "user" and rows[0]["text"] == "记住这句"
    assert rows[-1]["role"] == "assistant"


def test_new_brain_resumes_latest_session(tmp_path):
    """重启大脑后接着上次聊：同一落盘目录里新建一个 Brain，线程应还在。"""
    first, _ = _make_brain(tmp_path, [text_response("记下了。")])
    asyncio.run(first.run_turn(TurnRequest(text="记住这句"), lambda *_: None))

    second = Brain(tmp_path / "ws", tmp_path / "sessions", provider=FakeProvider([text_response("还在。")]))
    rows = second.thread_messages()
    assert rows and rows[0]["role"] == "user" and rows[0]["text"] == "记住这句"
    assert rows[-1]["role"] == "assistant"


def test_workspace_change_rebuilds_without_touching_session(tmp_path):
    """换工作区会重建 agent；ReactLoopAgent.session 只读，不能赋值。"""
    workspace_a = tmp_path / "a"
    workspace_b = tmp_path / "b"
    workspace_a.mkdir()
    workspace_b.mkdir()
    provider = FakeProvider([text_response("一。"), text_response("二。")])
    brain = Brain(workspace_a, tmp_path / "sessions", provider=provider)
    events: list[tuple[str, dict]] = []

    asyncio.run(brain.run_turn(TurnRequest(text="第一问"), lambda n, d: events.append((n, d))))
    events.clear()
    asyncio.run(brain.run_turn(
        TurnRequest(text="第二问", workspace=str(workspace_b)), lambda n, d: events.append((n, d))
    ))

    assert brain.workspace == workspace_b.resolve()
    assert [n for n, _ in events if n == "error"] == []
    assert events[-1][1]["reason"] == "stop"


def test_reset_starts_a_fresh_thread(tmp_path):
    brain, _ = _make_brain(tmp_path, [text_response("记下了。"), text_response("新线程。")])
    asyncio.run(brain.run_turn(TurnRequest(text="旧线程的问题"), lambda *_: None))
    old_id = brain.session.id

    new_id = asyncio.run(brain.reset())
    assert new_id != old_id
    assert brain.thread_messages() == []

    events: list[tuple[str, dict]] = []
    asyncio.run(brain.run_turn(TurnRequest(text="新线程的问题"), lambda n, d: events.append((n, d))))
    assert events[-1][1]["reason"] == "stop"


# ---------- 切句：与渲染页读同一张用例表 ----------


SHARED_CASES = json.loads(
    (Path(__file__).resolve().parent / "sentence-cases.json").read_text(encoding="utf-8")
)["cases"]


@pytest.mark.parametrize("case", SHARED_CASES, ids=[c["name"] for c in SHARED_CASES])
def test_sentence_rules_match_shared_cases(case):
    """渲染页的 renderer/sentence.js 跑同一张表。两边任何一边改了规则，这里先红。"""
    buf = SentenceBuffer()
    out = buf.push(case["text"]) + buf.flush()
    assert out == case["expect"]


def test_done_carries_sentence_total(tmp_path):
    """done 事件带上本轮一共说了几句，渲染页按它折叠。"""
    brain, _ = _make_brain(tmp_path, [text_response("第一句。", "第二句。", "第三句。", "第四句。")])
    events: list[tuple[str, dict]] = []
    asyncio.run(brain.run_turn(TurnRequest(text="说四句"), lambda name, data: events.append((name, data))))
    done = [data for name, data in events if name == "done"][-1]
    assert done["sentences"] == 4


def test_reset_waits_for_running_turn(tmp_path):
    """reset 取同一把锁：回合还在跑时调用，会等它收尾才换 session。"""
    brain, _ = _make_brain(tmp_path, [text_response("第一句。"), text_response("第二句。")])
    seen: list[str] = []

    async def scenario():
        running = asyncio.create_task(
            brain.run_turn(TurnRequest(text="正在跑的一轮"), lambda n, d: seen.append(n))
        )
        await asyncio.sleep(0)          # 让 run_turn 先拿到锁
        reset_task = asyncio.create_task(brain.reset())
        await asyncio.gather(running, reset_task)
        return reset_task.result()

    new_id = asyncio.run(scenario())
    assert new_id == brain.session.id
    assert brain.thread_messages() == []


def test_tool_budget_is_per_turn(tmp_path):
    """工具预算是每轮的：上一轮用完的次数不会吃掉下一轮的。

    回归自 docs/workflow/formal/pet-turn/：CountingTools.calls 曾是 Brain 实例
    的字段，从不重置，于是「每轮 20 次」实际是整条线程的累计上限。
    """
    # 每轮 12 次工具调用，然后一句话收尾。三轮都在 MAX_TOOL_CALLS 之下。
    per_turn = [tool_response("read", '{"file_path":"a.txt"}')] * 12 + [text_response("说完了。")]
    brain, _ = _make_brain(tmp_path, per_turn * 3)

    for index in range(1, 4):
        events: list[tuple[str, dict]] = []
        asyncio.run(brain.run_turn(TurnRequest(text=f"第 {index} 轮"), lambda n, d: events.append((n, d))))
        done = [d for n, d in events if n == "done"][-1]
        tools = [d for n, d in events if n == "status" and d.get("kind") == "tool"]
        assert done["reason"] == "stop", f"第 {index} 轮只调了 {len(tools)} 次工具，不该判 limit"
        assert len(tools) == 12, f"第 {index} 轮应当完成全部 12 次工具调用"


def test_tool_budget_boundary(tmp_path):
    """上限的边界：第 20 次放行，第 21 次拒绝。

    换个比较符（> 改成 >=）用户每轮就少一次工具调用，而上面的每轮预算测试
    （12 次）碰不到边界，照样全绿。
    """
    # 一轮里连续要 21 次；第 21 次应当被拒，标签只出现 20 个
    responses = [tool_response("read", '{"file_path":"a.txt"}')] * (MAX_TOOL_CALLS + 1) + [text_response("好。")]
    brain, _ = _make_brain(tmp_path, responses)
    events: list[tuple[str, dict]] = []
    asyncio.run(brain.run_turn(TurnRequest(text="刚好越过"), lambda n, d: events.append((n, d))))

    labels = [d for n, d in events if n == "status" and d.get("kind") == "tool"]
    done = [d for n, d in events if n == "done"][-1]
    assert len(labels) == MAX_TOOL_CALLS, f"上限内应当放行 {MAX_TOOL_CALLS} 次，实际 {len(labels)} 次"
    assert done["reason"] == "limit"


def test_reset_restores_tool_budget(tmp_path):
    """「新对话」之后预算是满的：reset 换掉的是会话，不该让新会话继承旧预算。"""
    per_turn = [tool_response("read", '{"file_path":"a.txt"}')] * MAX_TOOL_CALLS + [text_response("用满了。")]
    brain, _ = _make_brain(tmp_path, per_turn * 2)

    asyncio.run(brain.run_turn(TurnRequest(text="第一轮用满"), lambda *_: None))
    asyncio.run(brain.reset())

    events: list[tuple[str, dict]] = []
    asyncio.run(brain.run_turn(TurnRequest(text="新对话"), lambda n, d: events.append((n, d))))
    done = [d for n, d in events if n == "done"][-1]
    labels = [d for n, d in events if n == "status" and d.get("kind") == "tool"]
    assert len(labels) == MAX_TOOL_CALLS
    assert done["reason"] == "stop"
