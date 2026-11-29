## 问题

宠物怎么起停大脑服务？起不来、挂掉、没有 API key，各是什么表现？

已定：宠物拉起、退出带走、不自动重启、离线时卡片不可用、端口放配置。但具体机制还没定：用哪个 Python、工作目录、日志、怎么判断起来了、菜单重启怎么实现、没有 key 时是否还启动。

要定的是：进程管理细节与所有失败路径的用户可见表现。

类型：grilling
状态：已解决
阻塞于：05, 08

## 已知事实

- 本机 Python：`agent/server/wo-agent/.venv/Scripts/python.exe`（3.12），wo-agent 已 editable 装好。
- key 只从 `UTAGENT_API_KEY` / `DEEPSEEK_API_KEY` 读，没有配置文件来源；缺失时 `resolve_api_key` 抛 `LlmError(AUTH)`。
- 宠物现有 `bin/start.js` 负责清 `ELECTRON_RUN_AS_NODE` 并拉起 Electron，可作为进程管理的样板。
- 宠物主进程已有 `app.quit()` 路径（`/quit`、Esc、右键退出），要保证服务在这些路径上都被收掉。
- 验证手册 `verify/pet` 的 `cleanup` 只按 pid 收掉自己的实例；大脑是它的子进程，需要考虑验证时的收场怎么覆盖到它。

## 答案

`agent/client/pet/brain-client.js` 负责进程管理：

- **解释器**：默认 `agent/server/wo-agent/.venv/Scripts/python.exe`（包里已 editable 装好）；配置 `brain.python` 可覆盖。
- **工作目录与落盘**：`cwd` = `agent/server/pet-brain`；`--sessions` 默认 `<pet-brain>/sessions`，配置 `brain.sessions` 可覆盖（验证实例指到临时目录）。
- **启动**：`spawn(python, ['server.py', '--port', <brain.port>, '--sessions', …, '--workspace', …])`，`PYTHONUTF8=1`，删 `ELECTRON_RUN_AS_NODE`，stdout/stderr 追加到 `pet/state/brain.out`。
- **就绪**：`/health` 应答且 `ready` 字段可读；15 秒未就绪判离线。
- **健康**：每 5 秒一次，连续两次失败判离线；`ready:false` 单独显示「缺少模型凭据」。
- **没有 key**：服务照常起，`ready:false`，卡片顶部一条红字说明；输入框禁用。
- **关闭**：退出（Esc / 右键 / `/quit` / 关窗口）走 `brain.dispose()` 杀掉子进程；`restart()` 先 `/quit` 再重起。
- **重启入口**：右键菜单「重启大脑」「新对话」；不做自动重启。
- **验证隔离**：`verify/pet/verify.js` 在副本配置里覆盖 `brain.{port,brainDir,sessions,python}`，所以验证实例有独立端口与落盘，但用的是同一份服务代码。
