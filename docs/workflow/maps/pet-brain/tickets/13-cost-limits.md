## 问题

工具调用上限与墙钟上限具体是多少？到点怎么停、用户看到什么？

已定必须有这两道硬上限，任一触到就停，且停止不产生新一轮。但数值与从哪一层停还没定。

要定的是：两个上限的数值、计数从哪来（wo-agent 没有现成的「本轮工具调用数」计数器，只能从 `tool/call` 事件或包装的 `ToolExecutor` 数）、到点时是 `cancel` 还是拒绝下一次工具、用户看到什么、以及「这轮被截断」要不要写进会话日志。

类型：grilling
状态：已解决
阻塞于：08

## 已知事实

- `cancel(cause, keep_inbox=False)` 同步、可在 loop 线程调用；本轮以 `turn/end { reason: "aborted" }` 结束，`cause` 目前未写进日志。
- `save` 由宿主负责，被取消的轮次同样要落盘。
- `AgentOptions.max_tokens` 是单次请求的上限（CLI 用 1024），不是单轮累计；轮内可能多次请求。
- `usage` 可以从 `session` 投影读（`sum_usage` / `context_pressure`）。
- 工具执行没有事件，但可以包装 `ToolExecutor` 数调用，或事后读 `ToolCallEvent`。

## 答案

- **工具调用上限 20**、**墙钟 90 秒**，两个常数在 `brain.py` 顶部（`MAX_TOOL_CALLS` / `TURN_WALL_CLOCK_S`）。
- **计数位置**：包在 `ToolExecutor` 外的 `CountingTools` 数调用次数——循环每调一次工具就 +1，超限时先发一行标签再返回一个空错误结果，同时 `agent.cancel("tool-limit")`。
- **墙钟**：`loop.call_later(90, …)` 到点调 `agent.cancel("time-limit")`。
- **结束语义**：本轮以 `turn/end { reason: "aborted" }` 落盘；SSE 的 `done.reason` 映射成 `limit`，卡片追加一句「这一轮太长，我先停了。可以问细一点，或者让我接着看。」
- **不重试、不自动续跑**：停就是停，下一轮只能由人再说一句。
