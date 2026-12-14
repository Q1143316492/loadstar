## 32 Reflect

> 译自 `reference/poteto-plugins/pstack/skills/reflect/SKILL.md`（原文 77 行）。frontmatter 按原样保留并附中译。四份 `references/`（judgment-reviewer、tooling-reviewer、divergent-reviewer、synthesizer）未译。

**frontmatter**

- `name`: `reflect`
- `description`: `Spawn three parallel review subagents over the active transcript, surface learnings, and route each to a concrete edit on an existing skill. Use when the user says reflect.`（对当前对话记录拉起三个并行评审子智能体，把学到的东西浮出来，并把每一条路由到某份既有技能上的具体改动。用户说 reflect 时使用。）

---

# Reflect

从当前对话里挖出能留下来的经验，再把它们路由成技能改动。

## 什么时候调用

- 用户说了「reflect」或「/reflect」。
- 一项复杂任务（5 次以上工具调用）刚刚干净地落地，那套做法值得留下。
- agent 撞过死路，找到了能走通的路，而且这条路可以推广。
- 用户在任务中途纠正了 agent 的做法。
- 出现了一套非平凡的工作流，任何地方都没记下来。

对话琐碎、跑题，或已被某份既有技能覆盖且母 agent 正确遵循了它时，跳过。一次性的事情不是经验。

## 过程

### 1. 定位当前对话记录

母 agent 在扇出之前先找到自己的对话记录文件。系统提示里写明了当前工作区的 `agent-transcripts/` 目录；用那个路径。不要跨 `~/.cursor/projects/*/` 做 glob。那会跨工作区边界，读到无关项目的私密对话。

```bash
ls -t <agent-transcripts>/*.jsonl <agent-transcripts>/*/*.jsonl <agent-transcripts>/*/subagents/*.jsonl 2>/dev/null | head -10
```

三种对话记录布局：旧的平铺式（`<id>.jsonl`）、当前的嵌套式（`<id>/<id>.jsonl`），以及子智能体式（`<parent>/subagents/<child>.jsonl`）。

对每个候选，读第一行 JSONL，检查 `message.content[0].text` 是否包含这段对话开头的用户提示词。取对得上的那个路径。没有路径能对上时，写一份紧凑的会话摘录，拿它代替。

### 2. 并行拉起三个评审者

一条消息，三个 `Task` 调用，`subagent_type: generalPurpose`，每个都显式指定 `model:`，agent 模式（`readonly: false`）。评审者需要 MCP 访问来做上下文查询（对话记录里提到的工单、聊天串、可观测性追踪）；readonly 会剥掉 MCP。提示词禁止写文件；改动由母 agent 应用。

| 镜头 | `model` | 提示模板 |
|---|---|---|
| 判断 | 你配置的 reflect-judgment 模型（默认 `claude-opus-4-8-thinking-xhigh`） | `references/judgment-reviewer.md` |
| 工具 | 你配置的 reflect-tooling 模型（默认 `composer-2.5-fast`） | `references/tooling-reviewer.md` |
| 发散 | 你配置的 reflect-judgment 模型（默认 `claude-opus-4-8-thinking-xhigh`） | `references/divergent-reviewer.md` |

把每个模板逐字传入，在标注处替换成对话记录路径或摘录。评审者在 `Task` 响应体里返回发现。

### 3. 综合

一次 `Task` 调用，`subagent_type: generalPurpose`，用你配置的 reflect-judgment 模型（默认 `claude-opus-4-8-thinking-xhigh`），agent 模式（`readonly: false`）。综合者的质量检查包括抽查引用，这可能需要 MCP 访问；readonly 会剥掉 MCP。逐字使用 `references/synthesizer.md`，在标注处内联每位评审者的完整输出。综合者返回一份结构化的「接受 / 否决 / 待办」清单。

### 4. 结构强制检查

对综合者的「接受」清单做一次理智检查。任何一条如果能靠 lint 规则、脚本、元数据标记或运行时检查更可靠地强制，就把它从「接受」移到「待办」。综合者已经应用了这条标准；这是改动落地前的最后一遍。见 **encode-lessons-in-structure** 原则技能。

### 5. 应用

应用任何一条「接受」改动之前，先把综合者完整的「接受 / 否决 / 待办」输出摆给用户，等明确批准。用户挑选要应用哪一部分，也可能改路由方向。技能改动会影响组织里每一个未来的 agent；不要自动应用。

「待办」条目自动提交到你们团队用的 devex / 待办追踪器。那些是追踪器提交，不是技能改动。只有「接受」清单等待批准。

对每一条批准了的「接受」项，严格按 Routing 字段执行：

- 琐碎的既有技能改动（一行 bullet、一句收紧的话、修正一处过时事实）：母 agent 直接做。
- 实质性的既有技能改动（新的一节、新的模式表、超过约 10 行）：交给 Cursor 自带的 `create-skill` 技能，跑它的起草 / 测试 / 迭代回路。
- `tune description: <skill path>`（技能存在，但该触发时没触发）：交给 `create-skill`，跑它的 description 优化回路。
- `new skill via create-skill: <kebab-name>`：把创建交给 `create-skill`。不要临时自创形状。

你的环境附带 SKILL.md 校验器时，在声明完成之前对每份碰过的技能跑一遍。没有就跳过这一步。

### 6. 给用户做总结

短清单，不要开场白：

- 已应用的改动：`<skill path>`。每行一句，改了什么。
- 新建的技能：`<skill path>`。每行一句（少见）。
- 提交到 devex 追踪器的待办：`<issue title>`（`<tags>`）。每行一句。
- 丢弃的：每条被否决的发现一行，附综合者给的理由。
