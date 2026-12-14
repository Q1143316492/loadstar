## 35 Automate Me

> 译自 `reference/poteto-plugins/pstack/skills/automate-me/SKILL.md`（原文 109 行）。frontmatter 按原样保留并附中译。

**frontmatter**

- `name`: `automate-me`
- `description`: `Use for "automate me", "create/update/refresh my -mode skill", "turn/capture my preferences or working style into a skill", or wanting agents to follow how the user works. Drafts or revises a personal -mode skill via create-skill + unslop, optionally pulling fresh evidence from recent transcripts.`（用于「automate me」「创建 / 更新 / 刷新我的 -mode 技能」「把我的偏好或工作风格变成技能」，或希望 agent 按用户的工作方式行事。通过 `create-skill` 加 `unslop` 起草或修订一份个人的 `-mode` 技能，可选地从最近的对话记录里拉新鲜证据。）

---

# Automate me

一条引导流程，把用户的工作习惯变成 agent 会遵循的技能。产出是一份为用户量身定制的 `-mode` 技能（例如 `jay-mode`、`priya-mode`）。

这个技能编排另外三个：一次内联的挖掘（见第 1 步）、Cursor 自带的 `create-skill`（写作），以及 **unslop** 技能（文字纪律）。它只负责排序，不替代它们。

## 流程

### 0. 检查已有技能

在项目的 `.cursor/skills/` 或 `~/.cursor/skills/` 下，找与用户 handle 对得上的 `*-mode/SKILL.md`。存在时，用 `AskQuestion` 确认意图（除非用户已经说了「更新我的技能」之类）：

- 更新既有技能（重复运行时默认）
- 从头开始（少见；做之前先问为什么）

更新模式会改变后面流程：
- 第 1 步只挖技能最后一次编辑之后的历史（`git log -1 --format=%cI <path>`）。
- 第 2 步问的是变了什么、缺了什么，而不是从零收集什么。
- 第 4 步原地编辑既有文件。用户没否认过的部分保留；有新证据的部分修订；只有真正的新规则才加新的一节。

### 1. 挖掘他的历史

扇出之前先定位当前工作区的对话记录。系统提示里写明了工作区的 `agent-transcripts/` 目录。只用那个路径。不要跨 `~/.cursor/projects/*/` 做 glob。那会跨工作区边界，读到无关项目的私密对话。

在这个范围内调查最近的 agent 对话，找反复出现的模式。对历史切片并行跑多个子智能体（例如最近 2 到 4 周，切成 3 片，每片材料足够）。每个切片挖掘子智能体读母 agent 提供的工作区路径下的对话记录，找下面的信号，返回一份简短的、带证据指针的模式清单。值得找的默认信号：

- 回复偏好（长度、语气、格式、「说简单点」式的纠正）
- 委派习惯（子智能体、模型、专门的工作流、并行度）
- 验证姿态（「完成」意味着什么；单元测试还是实跑复现；评审者）
- 代码与文字纪律（风格、引用的原则、lint / 格式化工具）
- 流程习惯（worktree、commit、PR、评审 / 合并工具）
- 元偏好（任务中途修技能、提议新技能）

把一个信号提升之前，先跨切片交叉核对。在 2 片以上出现的模式是高置信度；孤立的信号很弱，通常丢掉。

### 2. 直接问用户

挖掘会漏掉还没出现过的意图。用 `AskQuestion` 工具（结构化多选），而不是让用户从零打字。认知负担更低，命中率更高。

形状：一两个问题，每个 4 到 6 个选项，类别型问题用 `allow_multiple: true`。先问宽（「哪些方面最重要？」），再对选中的方面用具体选项追问。结构化轮次之后，用一个自由聊天问题兜住选项没覆盖的。

不要一口气抛 20 个问题。两轮结构化加一个开放问题通常够了。

### 3. 归拢发现

把合并后的信号分组。常见的几组（只用在适用的地方）：

- **回复风格**：长度、语气、格式。
- **自主性**：不问就做多少；MCP 工具的使用。
- **先理解**：界定或调查一处改动时，该伸手去拿哪些技能。
- **子智能体**：默认、并行度、模型与任务的对应、专门的工作流。
- **文字 / 代码纪律**：原则、lint 工具、风格指南。
- **评审与验证**：复现姿态、验证技能、实跑测试工具。
- **流程**：git worktree、commit、PR、评审 / 合并工具。
- **技能**：技能写作习惯、先修技能、提议新技能。

**poteto-mode** 技能展示了形状。读它看粒度。不要抄它的内容；用户的规则和 poteto-mode 的不同。

### 4. 起草技能

用 Cursor 自带的 `create-skill` 技能来写这份技能。放置位置：

- 路径：项目里的 `.cursor/skills/<handle>-mode/SKILL.md`（或用户偏好个人技能时 `~/.cursor/skills/<handle>-mode/`）。
- Handle：用户的名，或他选定的标识。
- frontmatter 的 `description`：在他们的名字、`/<handle>-mode`、「按他们的风格工作」上触发，而不是在「写代码」「评审 PR」这类通用关键词上。
- frontmatter 格式：遵循 `create-skill` 的 YAML 规则。`description` 保持为一个 YAML 标量；标点或换行需要时，加引号，或用 `description: >-` 加缩进续行。
- frontmatter 默认 `disable-model-invocation: true`。模式技能重且主张强；只在用户显式调用（按名字或斜杠命令）时应用，不按 description 匹配自动触发。只有用户明确希望模式对每一轮都生效时才关掉它。

### 5. 迭代文字

对每一行应用 **unslop** 技能和 `create-skill` 的写作指南。两者都适用于任何给 agent 读的文字，不只是技能。

把草稿摆给用户，收反馈。预期会改多轮。狠心砍；模式技能不是手册。

### 6. 落地

在 main 之外开一个 worktree 干活。提交并开 PR，让用户能评审。不要直接推 main。

## 护栏

- **不要过拟合一次对话。** 一次说出、另一次被否掉的偏好是噪音。同一条要在多个实例里出现，才写下来。
- **不要耍聪明。** 复述别的技能的内容、自创隐喻、为 agent 读者写「诗意」散文，都是只有成本没有收益。保持可操作。
- **引用，不要内联。** 用户依赖的其他技能应当以路径引用出现，而不是粘贴摘录。他们维护在别处的原则文档同理。
- **节保持最少。** 只有用户在那里有一条具体的、非默认的规则时，才加一节。「沟通清楚」不配一节。「段落短。比较选项时用表格。只有条目真正并列时才用 bullet。」配。
- **命名约定写通用。** 祈使句里用「用户」或「人」，不要用作者的名。别人也可能读或采用这份技能。
- **不要强行对称。** 用户没有值得写下来的流程规则时，整节 Process 跳过。稀疏可以；臃肿不行。

## 评估

`-mode` 技能是主观输出。`create-skill` 式的测试 / 迭代基准回路在这里没用。跟用户做感觉检查：读起来像他吗？漏了什么吗？然后交付。

只有当技能的触发准确率在实践中确实成了问题时，才跑 description 优化回路。

## 什么时候不用

- 用户想要一个任务专用的技能（不是工作习惯）：只用 `create-skill`，不需要挖掘。
- 用户想留下一条窄的工作流（例如「我怎么写 commit message」）：那是普通技能，不是模式技能。

## 参考文件

- **poteto-mode** 技能：输出形状的范例。
- **unslop** 技能：每一行的文字纪律。
- Cursor 自带的 `create-skill` 技能：技能写作流程与写作指南。
