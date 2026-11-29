---
name: formal-pet-turn
description: "桌宠大脑的「一轮」：判「这一轮太长」必须是这一轮自己的工具调用撞的。检查 brain.py 的回合生命周期（cancel / 墙钟 / 工具上限 / 收尾）是否守住这条性质——改过 agent/server/pet-brain/brain.py 或调过 MAX_TOOL_CALLS 时跑。"
---

# 验证：桌宠大脑的回合生命周期

**先读 `docs/workflow/AGENTS.md`**（若存在）：本项目自己的工作流约定。

这条验证盯的是 `agent/server/pet-brain/brain.py` 里的一轮是怎么开始、怎么结束、什么情况下判「太长」或者「被中止」。**它不调模型**：所有检查都用假 provider 或模型，不联网、不花 token——模型调用本身是 wo-agent 的事，不归这里验。

## 验的是什么

**性质（平白的话）**：桌宠说「这一轮太长，我先停了」，只能是因为**这一轮自己**调工具调超了。它不能因为之前几轮攒下的次数，把一句压根没调工具的话判成太长。

**用户碰到的样子**：连着问七八个问题之后，之后每一句（哪怕只是「在吗」）都立刻回「这一轮太长」。

**为什么测试没触及**：`agent/server/pet-brain/tests/test_brain.py` 每条用例都新建一个 `Brain`，所以「跨轮次累积」这种事在单测里不存在。它不是某个输入错了，是一段时序。

## 现在的结果

**性质成立**（`check.sh` 退出码 `0`）。这条曾是发现，已修：

```
修复前                                    修复后
第 1 轮：12 次  'stop'   OK                第 1 轮：12 次  'stop'  OK
第 2 轮： 8 次  'limit'  FAIL ← 只调 8 次   第 2 轮：12 次  'stop'  OK
第 3 轮： 0 次  'limit'  FAIL ← 一次没调    第 3 轮：12 次  'stop'  OK
```

**当时的病根**：`CountingTools.calls` 是 **`Brain` 实例**的字段（`brain.py` 里它在 `CountingTools.__init__` 初始化、`execute` 里自增、与 `MAX_TOOL_CALLS` 比较），`_reset_turn_state()` 没清零。于是文档写的「每轮最多 20 次」实际是整条线程的累计上限。

**修法**：`_reset_turn_state()` 开头加 `if self._tools is not None: self._tools.calls = 0`，旁边留了注释指回本目录。单测另加 `test_tool_budget_is_per_turn`，三轮各 12 次工具，断言每轮都拿到 `stop`。

## 覆盖范围

| 文件 | 函数 / 字段 | 模型里对应 |
|---|---|---|
| `agent/server/pet-brain/brain.py` | `Brain.run_turn` | `StartTurn` / `Chat` / `Done` |
| `agent/server/pet-brain/brain.py` | `Brain._reset_turn_state` | `StartTurn` 里清零的那几行 |
| `agent/server/pet-brain/brain.py` | `Brain._done_reason` | `reason` 的取值 |
| `agent/server/pet-brain/brain.py` | `Brain.request_cancel` | `Cancel` |
| `agent/server/pet-brain/brain.py` | `CountingTools.execute` + `MAX_TOOL_CALLS` | `ToolCall` |
| `agent/server/pet-brain/server.py` | `POST /turn`、`POST /cancel` | 只是入口，不建模 |

**同步 commit**：`docs/workflow/formal/pet-turn/` 建立于 `d4989b9`，`brain.py` 的修复在同一提交之后跟进。改了 `_reset_turn_state` 或 `CountingTools` 之后重新跑一次 `check.sh`，通过就把这个 commit 往前移。

> 只有确认模型与检查仍描述新 commit 上的代码之后，才把上面这个 commit 往前移。改了 `brain.py` 的回合生命周期、`CountingTools`，或调过 `MAX_TOOL_CALLS`，就是该看一眼的信号。

## 怎么跑

一条命令：

```bash
bash docs/workflow/formal/pet-turn/check.sh
```

它做两件事：

1. **模型自检**——用 TLC 跑 `PetTurn.tla` 的两个变体：`ResetPerTurn=FALSE`（对应现在的代码）必须报出反例，`ResetPerTurn=TRUE`（对应修好之后）必须通过。这一步证明模型不是「怎么都过」也不是「怎么都挂」。
2. **真实代码**——`repro_counter.py` 用假 provider 在真的 `Brain` 上跑三轮，每轮 12 次工具调用，看 `done.reason` 是不是都被判成 `stop`。

退出码：`0` = 性质成立；`1` = 性质被破坏（看复现输出）；`2` = 环境缺件或模型自检失败（**不要**当产品结论）。

前置：`java` 在 PATH（Java 11+，本仓库验证时用 Temurin 21）；`agent/server/wo-agent/.venv` 建好；`tla2tools.jar` 放到 `agent/server/wo-agent/.vendor/tla/`（它不进版本库，从 <https://github.com/tlaplus/tlaplus/releases> 取；本仓库验证时是 TLC2 2.19 / 08 Aug 2024 那个 jar）。

**想看每一步为什么**：TLC 的输出是一串状态，读起来费劲。用 `/cwl-statechart` 读它——它把违反的那条路径画成最短状态序列，用平白的句子讲；通过时也会画出系统在状态之间怎么移动。

## 失败了，是真 bug 还是建模错

先看 `check.sh` 卡在哪一步：

- **第一步就 `exit 2`（模型自检失败）** → 是模型或环境的问题，不是产品结论。常见两个原因：`PetTurn.tla` 被改过导致两支结果反了；`java` 或 jar 不在。
- **第一步通过、第二步 `exit 1`** → 真实代码破坏了性质。看 `repro_counter.py` 打印的 JSON：哪一轮、这一轮实际调了几次工具、拿到的是 `limit` 还是 `stop`。
  - 「实际调用次数 < 20 却拿到 `limit`」→ 计数器没重置，就是这次的发现。
  - 「某一轮调了 > 20 次拿到 `limit`」→ 这是**正确**行为，说明性质写法或 `CALLS_PER_TURN` 被改坏了，去修 `repro_counter.py`。
- **TLC 自己报类型错误 / 语法错误** → 模型写坏了，不是产品问题。

## 要改这条验证时

- **改了回合生命周期的结构**（比如把 `run_turn` 拆成 prepare/execute/finish）：先改 `PetTurn.tla` 的注释里那张「对得上代码」的表，再确认 `StartTurn` / `ToolCall` / `Cancel` / `Done` 仍能一一指回具体函数。
- **调了 `MAX_TOOL_CALLS`**：模型里是 `CONSTANTS MAX_CALLS`，两份 `.cfg` 都要跟着改；`repro_counter.py` 从 `brain` 导入这个常量，不用动。
- **修好了计数器**：`check.sh` 会从 `exit 1` 变成 `exit 0`，**不需要**改模型——模型两个变体都保留，第一个继续当自检。
- **有意让它跨轮累计**（比如改成「每次新对话给 20 次预算」）：那这条性质本身要重写，`LimitWasSelfInflicted` 的平白表述也要跟着改；顺便更新 `agent/server/pet-brain/README.md` 里写的「一轮最多 20 次工具调用」。

## 没覆盖的

- **真实模型的流式时序**：假 provider 一次吐完整分片，不模拟 token 逐个到的节奏。句子的切分规则另有验证（`agent/server/pet-brain/tests/sentence-cases.json` 两端共用）。
- **墙钟上限**（`TURN_WALL_CLOCK_S = 90`）：模型里与工具上限合并成同一个 `limit` 出口，没有单独验「90 秒到点会不会打断正在跑的工具」。这一条 `test_brain.py` 也没测。
- **多个会话并排**：`Brain` 只有一条线程；多线程是 `server.py` 之上的事，不在模型里。
- **`reset()` 与 `run_turn` 的锁**：上一轮补过一次（`reset` 现在取同一把锁），`test_reset_waits_for_running_turn` 覆盖了；模型只把 reset 当作「下一轮开始」。
