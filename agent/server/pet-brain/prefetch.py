"""每轮开始前由大脑自己查好的工作区事实，以及 Claude Code 会话摘要。

模型拿不到 bash，git 状态只能这样来。预取只读、有超时、失败降级成一句话，
绝不让一轮因为查不到东西而失败。
"""

from __future__ import annotations

import subprocess
import time
from pathlib import Path

GIT_TIMEOUT_S = 3.0
MAX_LINES = 40

SESSION_FRESH_S = 30 * 60
MAX_SESSIONS = 5


def _git(workspace: Path, *args: str) -> str | None:
    try:
        done = subprocess.run(
            ["git", "-C", str(workspace), *args],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=GIT_TIMEOUT_S,
            check=False,
        )
    except (OSError, subprocess.TimeoutExpired):
        return None
    if done.returncode != 0:
        return None
    return done.stdout.strip()


def _clip(text: str, max_lines: int = MAX_LINES) -> str:
    lines = [line for line in text.splitlines() if line.strip()]
    if len(lines) <= max_lines:
        return "\n".join(lines)
    return "\n".join(lines[:max_lines]) + f"\n…（还有 {len(lines) - max_lines} 行）"


def prefetch_facts(workspace: Path) -> str:
    """拼成一小段写进系统提示词；不是 git 仓库时明说。"""
    if not workspace.exists():
        return f"工作区事实：目录不存在（{workspace}）。"

    branch = _git(workspace, "branch", "--show-current")
    status = _git(workspace, "status", "--short")
    commits = _git(workspace, "log", "--oneline", "-5")
    diffstat = _git(workspace, "diff", "--stat")

    if branch is None and status is None and commits is None:
        return f"工作区事实：{workspace.as_posix()} 不是 git 仓库（或 git 不可用）。"

    parts = [f"工作区事实（每轮开始时由宿主预取，可能比你之后的动作旧）：{workspace.as_posix()}"]
    if branch:
        parts.append(f"分支：{branch}")
    else:
        parts.append("分支：处于分离 HEAD 或读取失败")

    if status:
        changed = [line for line in status.splitlines() if line.strip()]
        untracked = [line for line in changed if line.startswith("??")]
        parts.append(f"未提交改动：{len(changed)} 个文件（其中未跟踪 {len(untracked)} 个）")
        parts.append(_clip(status, 20))
    else:
        parts.append("未提交改动：无")

    if diffstat:
        parts.append("改动量：\n" + _clip(diffstat, 10))
    if commits:
        parts.append("最近提交：\n" + _clip(commits, 5))
    return "\n".join(parts)


def conversation_context(sessions: list[dict], now_ms: float | None = None) -> str:
    """把宠物报上来的 Claude Code 会话压成几行；太旧的不写。"""
    if not sessions:
        return ""
    now = now_ms if now_ms is not None else time.time() * 1000
    fresh = [s for s in sessions if isinstance(s, dict) and now - float(s.get("lastEventTs") or 0) < SESSION_FRESH_S * 1000]
    fresh.sort(key=lambda s: float(s.get("lastEventTs") or 0), reverse=True)
    fresh = fresh[:MAX_SESSIONS]
    if not fresh:
        return ""

    rows = ["Claude Code 会话（最近活跃的几条；只是背景，不是你的对话）："]
    for item in fresh:
        title = item.get("title") or _dir_name(item.get("cwd")) or "未命名会话"
        state = item.get("state") or "unknown"
        rows.append(f"- {title}（{state}）")
    return "\n".join(rows)


def _dir_name(cwd) -> str:
    if not isinstance(cwd, str) or not cwd:
        return ""
    parts = [p for p in cwd.replace("\\", "/").split("/") if p]
    return parts[-1] if parts else ""


__all__ = ["prefetch_facts", "conversation_context"]
