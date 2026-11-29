# 给宠物接上大脑

## 目的地

在 lodestar 里落成 `agent/server/pet-brain/`：一个常驻的 Python 服务持有 wo-agent 的循环，宠物对话卡里人打一句话，它就对当前工作区跑一轮真实分析，把结论按句吐回卡片。**v1 抵达 = 在真实工作区上跑通一次带工具的分析，输出是人看得懂的短句。** 之后往哪长（受控 bash、跨会话、主动说话）由迭代决定，不在这张图里。

## 备注

- 这是 [`agent-monitor`](../agent-monitor/map.md) 「pet 接入 wo-agent 暂缓」那条的回访。那张图的约束继续成立：**wo-agent 是通用库，宠物逻辑一行都不准写进它里面**，本图只做非侵入式调用。
- 领域：wo-agent 的宿主接入、本机常驻服务、Electron 渲染页的流式与折叠。每个会话先看 [`verify/pet`](../../verify/pet/SKILL.md)（驱动宠物的既有手册）；拿不准时 `cwl-grilling` + `cwl-domain-modeling`。
- **本图把 v1 的执行也纳入**（与 `agent-hook` 图一致）：「接通 v1」是 task 票，不只是决策。
- 宿主接入的事实基线（2026-11-27 由子智能体逐条核对源码）：没有非 CLI 的组装入口，`cli/` 不在打包与安装路径上，组装要自己写 ~20 行；流式只有 `on_chunk`（同步、无 turn/step 标识、无句界）；工具执行的开始/结束无事件，要自己包 `ToolExecutor`；同进程可并发多个 `ReactLoopAgent`，无全局可变状态；`save()` 由宿主调用、同步整文件重写；没有「只读工具」开关，`bash` 不沙箱；运行时依赖仅 `httpx`；`.venv` 已装好，全量测试 3.8 秒。
- 固定偏好（画图前已逐条确认）：
  - 发起只能由人在宠物对话卡里说话触发，**钩子永不触发执行**；钩子事件只提供上下文。
  - 工具面是只读三件套（`read`/`grep`/`glob`）；`git` 事实由服务预取，不给模型 `bash`。
  - 工作区跟随最近活跃的 Claude Code 会话的 `cwd`，配置可覆盖。
  - 输出按句流式、工具动作只留一行标签、单条回复三句上限可展开、等待时显示「在想…」。
  - 宠物一条对话线程；「多个会话」指看得见多个 Claude Code 会话，v1 只作上下文。
  - 每轮落盘、默认续聊；成本有硬上限。
- 项目约定照旧：不自动提交；Markdown 严格 UTF-8 无 BOM。

## 已定决策

<!-- 索引：每条已解决的 ticket 一行 —— - [标题](tickets/NN-slug.md)：一行摘要 -->

- [谁发起、花多少钱](tickets/01-who-triggers-and-cost.md)：只有人在宠物对话卡里发出的消息才跑一轮，钩子只供上下文；每轮设工具调用次数与墙钟上限，到点停。
- [安全边界：只读工具面](tickets/02-readonly-tool-surface.md)：只挂 `read`/`grep`/`glob`，`git` 事实由服务预取；不给 `bash`，也不挂 `write`/`edit`，安全是结构事实而非正则白名单。
- [分析哪个工作区](tickets/03-workspace-follow.md)：跟随最近活跃 Claude Code 会话的 `cwd`，页眉显示路径，配置可覆盖，无活跃会话时退回 lodestar 根。
- [宠物怎么说话](tickets/04-speech-shape.md)：正文按句追加、单条最多三句可展开、工具动作一行标签、等待显示「在想…」、空闲隐藏气泡。
- [技术形态：常驻服务](tickets/05-service-shape.md)：`agent/server/pet-brain/` 常驻 Python HTTP 服务，进程内按对话线程持有 agent；宠物拉起、退出带走、不自动重启。
- [多会话与对话线程](tickets/06-multi-session-vs-thread.md)：宠物只有一条对话线程；Claude Code 的多个会话只作为上下文写进提示词，v1 不点名、不跨会话综合。
- [会话落盘与续聊](tickets/07-session-persistence.md)：每轮结束落 `.jsonl`，重启默认续上次对话，右键菜单提供「新对话」。
- [通信协议](tickets/08-protocol.md)：一条 `POST /turn` 就是一条 SSE 流；五个端点（`/turn` `/cancel` `/thread` `/health` `/reset`），五种事件（`status` `sentence` `done` `error`）；忙时排队、`Esc` 三段优先级、5 秒轮询健康。
- [对话卡的新形态](tickets/11-chat-card-shape.md)：选「A · 行内流」——用户那句在上、过程一行细字、回复一条气泡逐句变长；三句上限逐条折叠，新对话在页眉，停止保留已说出的句子。
- [桌面轻量提问](tickets/18-docked-input-shape.md)：窗口始终 240×240；胶囊悬停左右各长一格（左格预留），中间键原地不动；点气泡开对话卡，速问与卡片共用一条线程。
- [组装与只读落地](tickets/09-assembly-and-readonly.md)：组装住在 `pet-brain/brain.py`，从 `workspace.tools` 取工厂函数，不改 wo-agent；只读能力只挂 read/grep/glob。
- [预取哪些事实](tickets/10-prefetched-facts.md)：每轮取分支、`status --short`、`diff --stat`、最近 5 条提交，带截断与降级，进系统提示词的动态段。
- [进程起停](tickets/12-process-lifecycle.md)：宠物用 wo-agent 的 venv 拉起，日志进 `pet/state/brain.out`，5 秒健康轮询，不自动重启；验证实例覆盖端口与落盘。
- [成本上限](tickets/13-cost-limits.md)：20 次工具调用、90 秒墙钟，超限即 `cancel`，`done.reason="limit"`，卡片追加一句说明。
- [会话上下文进提示词](tickets/16-session-context-in-prompt.md)：最近 5 个 30 分钟内的会话，标题退回目录名，写明「只是背景」。
- [模型与参数](tickets/17-model-and-params.md)：`deepseek-v4-flash`、`max_tokens=1024`、不挂压缩、provider 可注入以便测试。
- [怎么验证](tickets/14-how-to-verify.md)：扩写 `verify/pet`，新增大脑功能文件；单测不花钱，真流与速问各跑一次。
- [跑通 v1](tickets/15-build-v1.md)：pet-brain 服务 + 宠物侧接线落地，真实一问一答、排队、停止、离线全跑过；附件见票内。

## 尚未明确

- 宠物状态与大脑状态的关系：brain 有自己的活动（在想、在读），要不要反映到宠物三态上。
- v1 之后的方向：受控 bash、跨会话综合、点名某个会话、关键词触发。
- 多台机器 / 远程会话要不要收。
- 对话线程的寿命：一条线程聊多久算太长、要不要自动压缩或强制新开。

## 超出范围

- 改 wo-agent 内核：本图只做非侵入式调用（沿用 agent-monitor 的约束）。
- 任何自动触发或定时分析：用户明确排除，起因是怕自动烧钱。
- **大脑主动发起轮次**（闲暇时自己扫一眼局面）：与「发起只能由人说话」正面冲突，用户已明确排除。
- Claude Code transcript 解析与跨会话综合：v2 的事。
- 视觉素材与动画制作：宠物「更像宠物」在本图里只指说话的形状，不指画面。
- 移动端、远程桌面、多用户。
- lodestar 其他技能的迭代。

