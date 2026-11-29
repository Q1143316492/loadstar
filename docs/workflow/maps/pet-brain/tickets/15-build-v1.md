## 问题

照已定的决策把 v1 接起来，并在真实工作区上跑通一次分析。这是本图纳入的执行票（见地图备注），不是一个待解的决策。

具体包括：

- `agent/server/pet-brain/`：常驻 HTTP 服务、组装 wo-agent（只读三件套）、预取 git 事实、按线程持有 agent、落盘与续聊。
- 宠物侧：拉起与收掉子进程、对话卡的流式/折叠/工具标签/在想…/离线/新对话、页眉的工作区路径。
- 一次真实运行：在 lodestar 里说一句话，拿到一段三句以内的现状摘要，证据留档。

完成后把宠物接上大脑这一层的操作写进技能（`workflow/cwl-pet/` 增一节，或新技能，按规模定）。

类型：task
状态：已解决
阻塞于：01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 18

## 结果

**落成了什么**

- `agent/server/pet-brain/`：`brain.py`（组装 + 一轮 + 切句 + 工具标签 + 上限）、`prefetch.py`（git 事实与 Claude Code 会话摘要）、`server.py`（HTTP + SSE）、`tests/`（16 条 fake provider 单测）、README。
- 宠物侧：`brain-client.js`（拉起 / 健康轮询 / SSE / 取消 / 回放）、`main.js`（串行队列、右键菜单、退出收尾）、`preload.js` 与 `renderer`（三格胶囊、速问输入、气泡、卡片的流式与待发）。
- `pet.config.json` 增 `brain.{enabled,port,python,workspace,brainDir,sessions}`；`.gitignore` 忽略大脑会话与缓存。

**怎么验证**

- `npm test`（宠物）与 `pytest agent/server/pet-brain/tests`（大脑）全绿。
- 一次真实流：`curl -N POST /turn` 拿到 `status → sentence → done stop`，`usage` 有 token 数。
- 一次真实桌面速问：悬停胶囊 → ✎ → 输入 → 回车 → 气泡「在想…」→ 工具标签 → 逐句回答；点气泡打开卡片看到完整问答与工作区路径。
- 排队（进行中回车 → 虚线待发 → 自动开跑）、停止（按钮回「发送」、已说出的句子保留）、离线（红条 + 输入禁用）各跑过一遍。
- 手册：`verify/pet/features/brain.md`。

**还差什么**

- 上下文压缩、模型选择、跨会话综合、点名某个会话：见地图「尚未明确」。
- 右键菜单的「重启大脑 / 新对话」只能人工点，未进自动配方。
- 宠物三态不反映大脑活动（在阅读时宠物仍按 Claude Code 会话显示）。
