# pet-brain

桌宠背后的大脑：一个常驻的 Python 服务，把 wo-agent 的循环包成「一句话进、几句结论出」的一轮，用 SSE 吐给宠物窗口。

**它不修改 wo-agent。** 只 `import` 它的公开包（`compose` / `agent` / `session` / `workspace` / `system_prompt`），组装代码住在本目录。

`agent/server/wo-agent` 是 git submodule（上游 `lodestar` 分支）。目录空的先跑 `git submodule update --init --recursive`。

## 边界

- **只读工具面**：只注册 `read` / `grep` / `glob`。写工具不在工具表里，`bash` 也不挂。
- **git 事实靠预取**：每轮开始前由 `prefetch.py` 读 `branch` / `status` / `diff --stat` / 最近提交，写进系统提示词。模型拿不到命令，拿得到事实。
- **发起只能来自人**：只有宠物对话卡发出的 `POST /turn` 会跑一轮；钩子事件不触发执行。
- **成本上限**：一轮最多 20 次工具调用、90 秒墙钟，触到即停。

## 跑起来

由宠物主进程拉起（见 `agent/client/pet/brain-client.js`）；也可以单独跑：

```bash
agent/server/wo-agent/.venv/Scripts/python.exe agent/server/pet-brain/server.py \
  --port 47910 --workspace d:/Workspace/lodestar
```

需要 `UTAGENT_API_KEY` 或 `DEEPSEEK_API_KEY`；没有时服务照常起，`/health` 返回 `{"ok":true,"ready":false}`。

## 端点

| 端点 | 用途 |
|---|---|
| `POST /turn` | `{text, workspace?, sessions?}`；响应体是 SSE 流 |
| `POST /cancel` | 停当前轮 |
| `GET /thread` | 当前对话线程的用户与助手消息，供卡片回放 |
| `GET /health` | `{"ok":true,"ready":bool,"reason":str}` |
| `POST /reset` | 开新对话 |
| `POST /quit` | 关服务 |

流事件：`status`（`thinking` / `tool`）、`sentence`、`done`（`reason` 取 `stop` / `limit` / `aborted`，另带本轮 `sentences` 总数）、`error`。

切句规则与渲染页的 `renderer/sentence.js` 是同一套，两端跑 `tests/sentence-cases.json` 的同一张用例表。

## 文件

- `brain.py` —— 组装、一轮的执行、切句、工具标签、上限。
- `prefetch.py` —— 工作区事实与 Claude Code 会话摘要。
- `server.py` —— HTTP + SSE；agent 调用全部投递到同一个 asyncio 循环。
- `tests/` —— 纯逻辑单测，fake provider，不碰网络与 key。

```bash
agent/server/wo-agent/.venv/Scripts/python.exe -m pytest agent/server/pet-brain/tests -q
```
