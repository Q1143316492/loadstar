"""在真实代码上复现「工具调用上限是不是每轮的」。

不碰网络、不花 token：用一个假的 provider，让每轮做固定次数的工具调用。

用法（任何目录都行）：
    agent/server/wo-agent/.venv/Scripts/python.exe docs/workflow/formal/pet-turn/repro_counter.py

判据：每一轮的 done.reason 都该是 "stop"——每轮 12 次工具调用，远低于
brain.MAX_TOOL_CALLS = 20。任何一轮拿到 "limit"，就是每轮上限被当成了整条
线程的上限。
"""

from __future__ import annotations

import asyncio
import json
import sys
import tempfile
from pathlib import Path

# 本文件在 docs/workflow/formal/pet-turn/：往上四级是仓库根。
REPO_ROOT = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(REPO_ROOT / "agent" / "server" / "pet-brain"))

from brain import MAX_TOOL_CALLS, Brain, TurnRequest  # noqa: E402
from llm.types import (  # noqa: E402
    BlockStart,
    FinishChunk,
    FinishReason,
    TextDelta,
    ToolCallDelta,
)

CALLS_PER_TURN = 12  # 远低于 MAX_TOOL_CALLS；两轮加起来才越过它


class FakeProvider:
    """按序吐固定分片，不联网。"""

    def __init__(self, responses: list[list]) -> None:
        self._responses = list(responses)
        self.calls = 0

    async def stream(self, request, signal=None):
        chunks = self._responses[min(self.calls, len(self._responses) - 1)]
        self.calls += 1
        for chunk in chunks:
            yield chunk


def tool_call() -> list:
    return [
        BlockStart(index=0, block_type="tool-call"),
        ToolCallDelta(index=0, id="c", name="read", arguments_delta='{"file_path":"a.txt"}'),
        FinishChunk(reason=FinishReason(kind="tool-calls")),
    ]


def text_turn(text: str) -> list:
    return [
        BlockStart(index=0, block_type="text"),
        TextDelta(index=0, text=text),
        FinishChunk(reason=FinishReason(kind="stop")),
    ]


def main() -> int:
    workspace = Path(tempfile.mkdtemp())
    (workspace / "a.txt").write_text("hi\n", encoding="utf-8")

    # 每一轮：N 次工具调用，然后一句收尾。假 provider 按顺序喂。
    per_turn = [tool_call()] * CALLS_PER_TURN + [text_turn("说完了。")]
    responses = per_turn * 3
    brain = Brain(workspace, Path(tempfile.mkdtemp()) / "sessions", provider=FakeProvider(responses))

    findings = []
    for index in range(1, 4):
        events: list[tuple[str, dict]] = []
        asyncio.run(brain.run_turn(TurnRequest(text=f"第 {index} 轮"), lambda n, d: events.append((n, d))))
        done = [d for n, d in events if n == "done"][-1]
        tools = [d for n, d in events if n == "status" and d.get("kind") == "tool"]
        declared = index <= 2  # 前两轮各调 12 次；第三轮只聊天，一次都不该有
        expected = "stop"
        ok = done["reason"] == expected
        if not ok:
            findings.append(
                {
                    "round": index,
                    "reason": done["reason"],
                    "tool_labels": len(tools),
                    "expected": expected,
                }
            )
        print(
            f"第 {index} 轮：工具 {len(tools):>2} 次（本轮声明 {CALLS_PER_TURN if index <= 2 else 0} 次）"
            f"  done.reason={done['reason']!r}  期望 {expected!r}  {'OK' if ok else 'FAIL'}"
        )

    print()
    print(f"brain.MAX_TOOL_CALLS = {MAX_TOOL_CALLS}（文档说这是每轮上限）")
    if findings:
        print("性质被破坏：某几轮没调够自己的预算也被判「太长」。")
        print(json.dumps(findings, ensure_ascii=False, indent=2))
        return 1
    print("性质成立：每一轮都只按自己的工具调用数判定。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
