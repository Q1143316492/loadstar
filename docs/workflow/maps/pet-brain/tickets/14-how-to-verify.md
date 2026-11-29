## 问题

接上大脑之后，怎么证明宠物还是对的？

现有的 `docs/workflow/verify/pet/` 手册覆盖宠物自身的显示、预警、对话卡与生命周期。大脑带来一个新进程、一条流式通道、一套只读工具面和一个落盘目录——这些都在现有手册的覆盖范围之外。

要定的是：扩写 `verify/pet` 还是新开 `verify/brain`、哪些行为必须进地图、哪些只能人工看、以及「不花真钱」怎么做到（fake provider 还是真 key 跑一次）。

类型：grilling
状态：已解决
阻塞于：08, 11

## 已知事实

- wo-agent 的单测全部用 fake provider / `httpx.MockTransport`，不依赖网络与 key；255 个测试 3.8 秒跑完。
- `verify/pet/verify.js` 起的是真实 Electron 实例（副本），能点按、输入、截图、读 `/state`；它按 `run.json` 的 pid 收尾。
- 大脑是宠物子进程，验证实例会连带起一个真的大脑服务——除非有办法让它指向假的 provider。
- 宠物的钩子模拟器 `hooks/simulate.js` 已经在用，能造多会话上下文。

## 答案

**扩写 `docs/workflow/verify/pet`，不新开手册。** 大脑是宠物的一部分，用户看到的行为也都在宠物窗口里。

- 新功能文件 [`verify/pet/features/brain.md`](../../../verify/pet/features/brain.md)：速问、卡片流式、排队、停止、离线、回放，外加拉起与进程收尾。
- `verify/pet/verify.js` 的 `launch` 增加三件事：副本配置里覆盖 `brain.{port,brainDir,sessions,python}`；`brainDir` 指向仓库里的真代码；端口与落盘按实例隔离。这样验证实例有独立的大脑，但跑的是同一份服务。
- **不花真钱**的部分：切句、工具标签、上限、预取、会话摘要都有 fake provider 单测（`agent/server/pet-brain/tests`，16 条，0.8 秒）。**必须花真钱**的部分：一次真实流（`curl -N POST /turn`，`done.usage` 里有 token 数）与一次真实的桌面速问——各一次就够，不是每次跑全套。
- 不能自动驱动、只能人工看的：原生右键菜单（重启大脑 / 新对话）。
