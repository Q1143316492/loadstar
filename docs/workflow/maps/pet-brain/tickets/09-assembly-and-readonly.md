## 问题

服务里的 wo-agent 怎么组装？只读工具面怎么落到代码上？要不要给 wo-agent 加一个公开的组装入口？

已定：工具只挂 `read`/`grep`/`glob`，用「工具表里根本没有写工具」的方式保证；服务在 `agent/server/pet-brain/`；wo-agent 一行不改。

要定的是：组装的代码写在哪、复用 `cli/boot.py` 还是照抄、只读 Capability 怎么写、系统提示词怎么拼、要不要反过来给 wo-agent 提一个工厂函数。

类型：grilling
状态：已解决
阻塞于：无

## 已知事实

- 没有非 CLI 的组装入口；`cli/` 不在 pip 包内，从仓库外 `import cli` 失败。
- `ReactLoopAgent(session, provider, options, tools, system_prompt=None, compaction=None, on_chunk=None, providers=None)`。
- `WorkspaceCapability.mount` 永远注册 read/write/edit；`make_read_tool` 等工厂存在于 `workspace/tools.py` 但没有从 `workspace/__init__.py` 导出。
- `SystemPromptCapability(identity=..., persona=...)`、`AgentsMdCapability(root)`、`SkillCapability(*dirs)` 可选。
- `SearchCapability` 需要 `rg`，找不到时构造即抛 `RG_NOT_FOUND`。
- `ToolGuard` 能按名拒绝，但被拒的工具仍在 schema 里可见（已定不走这条路）。
- 关键张力：宿主需要 `make_read_tool` 这类工厂，但它们在 wo-agent 里是内部函数且未导出。「不改 wo-agent」与「不加可 import 的公开缝」之间需要一次取舍——最小的改动可能是从 `workspace/__init__.py` 导出几个已有函数（不新增逻辑），这算不算破例要在票里说清。

## 答案

组装代码住在 `agent/server/pet-brain/brain.py`，不往 wo-agent 里加任何东西：

- **工具从子模块直接取**：`from workspace.tools import make_read_tool, make_grep_tool, make_glob_tool`。`__all__` 不限制属性访问，所以不必改 wo-agent 的导出，也不必新造工厂。
- **只读能力类** `ReadOnlyCapability` 只注册这三把；`SearchCapability` 不用（它总会成对挂 grep/glob，且需要 `rg` —— 本目录自行 `shutil.which("rg")`，找不到就只挂 `read`）。
- **系统提示词** = `SystemPromptCapability(persona=…)`（桌宠人格）+ `ReadOnlyCapability` 的工作区说明 + 一个动态段 `_ContextCapability`，每步求值，读当轮的预取事实与会话摘要。
- **循环** `ReactLoopAgent(session, provider, options, tools, system_prompt=…)`，不挂压缩。
- 工具执行外面包一层 `CountingTools`，负责数调用与发一行标签（见「成本上限」票）。

测试断言工具表只有 `read` / `grep` / `glob`，写工具在结构上不存在。
