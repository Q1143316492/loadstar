# 大脑对话

宠物收起时也能问一句：点胶囊悬停出的 ✎（或打开对话卡打字），大脑跑一轮只读分析，结论按句进气泡、进卡片。这是宠物第一次真正调用模型，也是唯一花 token 的地方。

## Sub-features

- `brain-launch` 宠物启动时拉起 `agent/server/pet-brain/server.py`，`/health` 返回 `ready`。
- `brain-quick` 悬停胶囊 → 点 ✎ → 输入 → Enter：窗口不变尺寸，气泡依次显示「在想…」「在读 X」「逐句回答」，说完按配置秒数自动收起。
- `brain-card` 点气泡或 💬 打开对话卡：页眉只放头像、名字、工作区路径（末两级，悬停看全路径）和三个按钮——设置、清空、收起；列表里是这一问一答；三句以上显示「展开」。
- `brain-queue` 轮次进行中回车再发一句：消息以虚线「待发」入列，当前轮结束后自动开跑。
- `brain-stop` 轮次中点「停止」：本轮以 `aborted` 收尾，已说出的句子保留，待发清空。
- `brain-offline` 大脑不在时：卡片顶部红条、输入框禁用、气泡不再假装在想。
- `brain-thread` 收起再打开、或重启宠物：`GET /thread` 回放这条对话线程。

## How to get to it (user POV)

- 收起态：鼠标悬停宠物下方胶囊 → 右边出现 ✎ → 点它变输入框 → 说完回车。
- 收起态看结果：宠物头顶气泡，最多三行，到点自动收起；点气泡打开对话卡看全文，点空白处立刻收起。
- 展开态：卡片里打字回车；进行中按钮变「停止」，回车变「排队」。
- 右键宠物：重启大脑 / 新对话。

## Driving it with verify.js

Preconditions:

- 实例由 `verify.js launch` 起；`run.json` 的 `config.brain.port` 是这次的大脑端口，`config.brain.sessions` 是它的落盘目录。
- 环境里有 `UTAGENT_API_KEY` 或 `DEEPSEEK_API_KEY`，否则只能验证离线态。

- **大脑起来了。** 跑 `curl -s http://127.0.0.1:<brainPort>/health`：`{"ok":true,"ready":true}`。`ready:false` 说明没 key。
- **直接看流（花 token）。** 用 `curl -N -X POST http://127.0.0.1:<brainPort>/turn -H "Content-Type: application/json" --data-binary @body.json`，body 是 UTF-8 文件 `{"text":"用一句话说这个仓库在做什么"}`。应看到 `status thinking` → 若干 `status tool` → `sentence` → `done stop`。中文不要写在命令行里（Windows 控制台编码会把 body 变成非 UTF-8）。
- **桌面速问。** `hover --selector '#capsule'` 让胶囊展开，`visible --selector '#chat-ask'` 确认 ✎ 的宽度从 0 变成 26，再 `click --selector '#chat-ask'`；`visible --selector '#quick-box'` 为 `true` 且 `input.focus:"quick-input"`。`type --text '…'` 后 `key --key Enter` 提交。结果：`snap` 里 `bubble.visible:true`、`bubble.tone:"status"`、`bubble.timer:false`，随后工具标签、逐句回答。
"`）的 Enter 提交。结果：`snap` 里 `bubble.visible:true`、`bubble.tone:"status"`、`bubble.timer:false`，随后工具标签、逐句回答。

- **气泡是瞬时的。** 一轮结束后气泡按 `settings.autoHideSeconds` 收起（仓库配置里当前是 5 秒，代码缺省 10，0 = 不收）。量法：记 `snap` 的 `bubble.visible` 从 `true` 变 `false` 的时间，与 `settings.autoHideSeconds` 比对；`bubble.timer` 应在说完后为 `true`。气泡上**没有**「看详情」这类文字；`#bubble-more` 不存在。
- **点空白处收起。** 气泡可见时跑 `tap --at 20,20`（窗口左上角，不属于宠物、胶囊、气泡、对话卡）：`bubble.visible` 立刻变 `false`。点宠物本人不算空白，气泡不动。
- **设置面板。** 对话卡页眉的齿轮打开设置：`snap` 的 `chat.settingsOpen` 为 `true`、`settings.autoHideSeconds` 是当前值；`#setting-bubble-autohide` 的 `value` 与它一致。改值后点 `#settings-save`：`settings.autoHideSeconds` 立刻变成新值，`pet.config.json` 的 `bubble.autoHideSeconds` 跟着变。
- **收起速问。** 用 `visible --selector '#quick-box'` 看开合：点 `#quick-close` → 不可见、`#capsule` 重新可见；空输入时点窗口空白（`tap --at 20,20`）→ 失焦后同样收起；有字时点空白 → **仍可见**，`snap` 的 `input.quick` 里字还在。
- **打开详情。** 点 `#bubble`（气泡带 `status` 类时不可点）：`snap` 的 `chat.open` 为 `true`、`bubble.visible` 为 `false`、`window.width` 约 521、`chat.path` 是 `…/<末两级>`（`chat.pathTitle` 是全路径）、`chat.messages` 里出现这一问一答。
- **排队。** 卡片里发一句，进行中再发一句：`snap` 的 `chat.messages` 里第二条 `queued:true`、`turn.queued` 为 1。第一轮 `done` 后它变成普通消息（`queued:false`）并开始。回车排队；进行中点 `#chat-send` 是停止，不是再发一句。
- **停止。** 进行中点 `#chat-send`：`snap` 的 `turn.active` 回 `false`，已出现的句子仍在 `chat.messages` 里；再点一次不会重复取消。
- **离线。** `curl -X POST http://127.0.0.1:<brainPort>/quit`，等约 10 秒（两次 5 秒健康探测）：`snap` 的 `chat.banner` 含「大脑离线」、`input.disabled` 为 `true`。
- **取证。** 速问一屏、卡片一屏各抓一份；同时把 `<brainPort>/thread` 的响应存下来作为服务端事实。


- **快照接口。** `snap` 读的是渲染页的 `window.petSnapshot()`，不是 DOM 转储。字段：`state` / `img` / `unread` / `bubble{visible,text,tone,timer}` / `chat{open,settingsOpen,banner,path,pathTitle,messages[{from,text,queued,live,more,expanded}]}` / `statusText` / `turn{active,phase,queued}` / `brain` / `workspace` / `settings` / `input{value,quick,disabled,focus}` / `window` / `pet`。DOM 结构变了不影响它；接口缺失时 `snap` 会直接报错。

## Gotchas

- **花真钱**：这是唯一会调模型的路径。测试时一轮就够；`done.usage` 里有本次 token 数。
- 大脑跑的是**仓库里的真代码**（`agent/server/pet-brain`），不是实例副本；改 `brain.py` 不用重装宠物，但**要重启大脑**（右键「重启大脑」）才生效。
- 宠物启动时若没 key，大脑照样起、`ready:false`；补上 key 后要重启大脑。
- 健康探测 5 秒一次、连续两次失败才判离线，所以杀掉大脑后界面要等约 10 秒才变。
- 一轮硬上限 20 次工具调用 / 90 秒；撞限时 `done.reason=limit`，卡片会多一句说明。
- 原生右键菜单（重启大脑 / 新对话）CDP 点不到，需要人工点一下。
- 换工作区会**重建 agent**（`ReactLoopAgent.session` 是只读属性，不能赋值）；走 `POST /turn` 带不同 `workspace` 就能触发，失败会以 `error` 事件出现在卡片里。
- 一轮的准备阶段（切工作区、预取事实）出错也会发出一条 `error` + `done`；如果看到只有「在想…」然后没了，先看 `app/state/brain.out`。
- 大脑进程的日志在实例的 `app/state/brain.out`；`cleanup` 只保留 `evidence/`，看不到日志时去这里找。
