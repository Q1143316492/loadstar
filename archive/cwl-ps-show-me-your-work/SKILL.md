---
name: cwl-ps-show-me-your-work
description: "为长时间运行或无人值守的工作留一份可评审的决策痕迹：一个 TSV 日志，一行一个决策（是什么、为什么、证据、结果）。默认只在本地；当评审者需要靠这份痕迹才能信任结果时才提交。用于 /show-me-your-work、自主运行或多阶段运行，或人离开一段后回来评审的工作。"
disable-model-invocation: true
---

# Show me your work

对于事后才由人评审的工作，一份决策痕迹让人能重建「决定了什么、为什么、凭的是什么证据」，不必重跑那遍工作，也不必通读整份对话记录。保持一份唯一的日志，这样痕迹前后一致，未来的 agent 也找得到。

## 格式

一个 TSV 文件，一行一个决策。之所以用 TSV，是因为 GitHub 会把它渲染成可排序的表格，`column -s$'\t' -t` 和电子表格都能读，追加一行只需一条命令。单元格保持单行。证据是一个指针，不是一段文字。

拷贝 `references/decision-log-template.tsv`（表头行）开始一份干净的日志。列：

- **ts。** ISO8601 时间戳。时间轴。
- **phase。** 阶段或工作流。
- **decision。** 选了什么或做了什么，一行。
- **why。** 用朴素的话写原因。如果某条原则驱动了它，直说（`explored options first, this was a one-way door`），不用行话标签。
- **evidence。** 能证明它的链接或路径：提交 SHA、PR 编号、`file:line`，或产物、trace、截图路径。绝不要一段话。
- **result。** 结果或谓词状态：`tests green`、`reverted`、`pixel-diff 0`、`INCONCLUSIVE`、`open`。

一个例子，用朴素的话写，评审者扫一眼就能读。只是示意，不要把这些行拷进真实日志。

```
ts	phase	decision	why	evidence	result
2026-05-24T09:02:00Z	frame	counted the work first, about 100 components and roughly 75 hours	wanted to know the size before starting a long run	commit 3a9f1c2	found 5 things to sort out before starting
2026-05-24T09:40:00Z	harness	took screenshots of the old version before changing anything	so we can compare old against new and catch any visual change	scripts/snapshot.sh, baseline/	saved 120 reference screenshots
2026-05-24T11:15:00Z	widget	moved the widget styles over without changing how it looks	keep the change small and the result identical	commit 7c21e0a, pixel-diff 0	looks identical, tests pass
2026-05-24T12:30:00Z	widget	threw out a helper's work because its screenshots were blank	checked the real files instead of trusting its summary	worktree reset	reverted, tightened the instructions for next time
```

## 记一行

每条都按「跟队友说你做了什么」的方式写。朴素的话、具体的动作，不要 AI 腔或抽象行话（**unslop** 技能同样适用于日志文字）。评审者不解码就能读懂每一行。

用 helper 保证行格式正确：`scripts/log.sh <logfile> <phase> <decision> <why> <evidence> <result>`。它会盖上 `ts`，首次使用时写表头，去掉多余的 tab 与换行，并把任何以 `=`、`+`、`-`、`@` 开头的单元格前面加一个单引号，这样评审者在电子表格里打开日志时不会触发公式执行。裸 `printf` 追加一行也行，但单元格来自生成或用户提供的文字时，同样要处理这些字节。

记决策点与检查点，不是每个动作：一个选定的分叉、一个完成并带验证结果的单元、一次转向或回滚及其触发原因、一个浮出的阻塞、一次闸门修复。循环运行一轮一行。琐碎与不言自明的跳过。

## 放在哪里

默认日志是工作产物，不提交。放在工作目录的 `decisions.tsv`，或多个努力同时跑时放在 `.audit/<task-slug>.tsv`，不纳入 git。大多数工作不需要提交的痕迹；本地日志仍然能让这次运行保持诚实，结束后可以丢弃。

只有当工作足够宏大、评审者需要靠这份痕迹才能信任结果时才提交：一次大型跨语言移植、多周迁移、任何需要展示信心而不是假定信心的东西。提交的日志会在 PR 里渲染成表格。

## 规则

- 一行就是一个决策或检查点。一行写不下，说明决策还没想清楚。
- 只追加。错误的判断用新的一行取代它，绝不编辑或删除历史。
- 优先由提交进仓的脚本产出的证据，而不是手工一次性产物，这样评审者能重跑（**encode-lessons-in-structure** 原则技能）。

## 对着会话记录审计日志

运行结束时、交回之前，检查日志说的是不是真话。这次运行的记录在活动工作区的 `agent-transcripts/` 目录下（系统提示里写明了路径）。不要跨 `~/.cursor/projects/*/` 通配，那会读到无关的私人对话。拿日志对着实际发生的事走一遍：

- 每一行都对应一个真实动作。删掉编造的或「打算做」的条目。
- 每一行的证据都能解析，并且显示这一行所说的事。
- 塑造了这次工作却没被记下的分叉、转向或放弃的做法，是一个缺口。补上。
- 删掉凑数的。没人会审计的行，不配占位置。

修日志，不修故事。工作偏离了某一行所说，是那一行错了。

## 对痕迹做跨模型评审

交回之前，必须派一个子智能体，模型家族与做这份工作的不同。自我评审不是替代品；要点是带来你自己给不了的新鲜眼睛。子智能体读审计痕迹与这次运行的记录，然后标出用户该注意的东西。不是重做工作，是扫一遍哪里不理想或有风险。

- 证据薄弱或缺失的决策。
- 跳过的验证步骤，或记录里声称了却没有证据的验证。
- 事后看有风险的选择（过早、范围蔓延、给症状糊膏药）。
- 用户随手一扫会漏掉的缺口。

任何产出了痕迹的运行，回复末尾都要有「注意」一节。第一行写评审者的模型（`reviewed by <model>`），然后逐条列出标记，指向具体的行或时刻。「没有标记」是合法值；模型名不能省。自我审计问的是日志说的是不是实话；这一步问的是即使说的是实话，用户仍该细看什么。

## 评审一份痕迹

从上往下读，顺着证据指针，抽查。GitHub 把提交的 TSV 渲染成表格；`column -s$'\t' -t decisions.tsv` 在终端里渲染。证据解析不了的行，或结果未验证的行，就是审计抓到的缺口。

## 组合这个技能

其他技能把它们的审计痕迹路由到这里，而不是另造一份。按名字引用它，让它拥有格式；不要复述这些列。
