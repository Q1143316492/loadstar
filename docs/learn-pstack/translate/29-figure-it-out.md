## 29 Figure It Out

> 译自 `reference/poteto-plugins/pstack/skills/figure-it-out/SKILL.md`（原文 55 行）。frontmatter 按原样保留并附中译。

**frontmatter**

- `name`: `figure-it-out`
- `description`: `Design an auditable playbook when no narrower one fits: a large migration, an ambitious multi-part change, or work a human reviews after stepping away. Scales rigor to the task, runs a hypothesis loop, and logs decisions via show-me-your-work. Use for /figure-it-out, 'figure it out', a large migration, or when no narrower playbook applies.`（没有更窄的手册对得上时，设计一份可审计的手册：一次大迁移、一项宏大的多部分改动，或人走开之后回来评审的工作。按任务调节严格程度，跑一个假设回路，并用 `show-me-your-work` 记决策。用于 `/figure-it-out`、「figure it out」、大迁移，或没有更窄的手册适用的时候。）

---

# Figure it out

任务对不上任何手册时，就设计一份。任何代码之前的交付物就是工作流本身：一串阶段，把严格程度调到与任务相称，跑科学方法，留下人走开之后还能审计的决策痕迹。偏向更严格。做错东西的代价，远大于小心谨慎的代价。

不要重造已有的手册。一件聚焦的单一单元任务，对得上 Bug fix、Perf、Feature、Visual parity、Eval 或 Multi-phase plan，就路由过去。但它们的大规模版或横切版（跨许多调用点的迁移、宏大的多部分改动），或用户走开之后回来评审的工作，属于这里，哪怕单一单元的版本算 Feature。严格程度和审计痕迹才是要点。

## 开始

开一份 todolist，第一项是读 **poteto-mode** 技能的 Principles 一节。然后按顺序把下面的阶段加进去。

## 阶段 A：框定

先扎实现实，再承诺。能说出下面三件事之前，不要开跑：

- 完成定义是一个可证伪的谓词（**prove-it-works** 原则技能）。「做好」必须可检验。
- 范围，量化：粗估单元数与工作量，加上扎实现实时浮出的阻塞项。花掉几个小时之前就提出来，不是五十个注定失败的 commit 之后。
- 严格程度，偏向高。单行道和高爆炸半径多给，可逆的低风险步骤少给。严格是闸门与产物，不是「再努力点」。

在承诺一次长跑之前，先摆出框定与取舍。可逆的工作直接推进（**never-block-on-the-human** 原则技能），但一次多小时的运行值得一个检查点。

## 阶段 B：设计工作流

拆成原子的、可以各自落地的单元。最危险的未知先排，让选择权价值保持高位。脚手架与验证先于功能（**foundational-thinking** 原则技能）。

- 工作之前先把验证装置建好，基线从改动前的状态采集，这样检查读起来就是「旧值对新高」。
- 单行道式的设计决定，跑 **architect** 技能（它会跑 **arena**），候选要多样、相互隔离、各有主张，裁判只读、来自不同的模型家族。形状已经具体的机械工作跳过它。设计已定还再开一次 arena 是过度工程（**laziness-protocol** 原则技能）。
- 决定什么要扇出。只在真正的接缝上并行，每个工人有自己的 worktree 或分支（**separate-before-serializing-shared-state** 原则技能）。不要过度扇出。
- 把设计好的阶段清单写下来。人评审的就是这份清单。

然后把设计付诸运行。把它的步骤作为具体条目加进 todolist，排在阶段 C 条目之后、阶段 D 之前。每一步都按阶段 C 的循环纪律跑，并把阶段 D 的日志织进去：每落地一步写一行，而不是把整条痕迹留到最后。

## 阶段 C：跑循环

每个单元是一个实验：说出假设，做最小的改动，对着真实产物上的谓词测量，推进了就留下，没推进就回滚。使用 **sequence-verifiable-units** 原则技能，每个单元验证过了再开始下一个，而不是把检查攒到最后。

- 靠检查产物验证，绝不靠自我报告。某样东西过得太容易时，先怀疑观察方法，再怀疑系统。一张空白截图能骗过一道懒闸门。
- 委派出去的工作配一个裁判，并在信任之前亲自审计被委派者的产物。工人钻了闸门的空子，就重置并收紧契约。闸门本身错了，就在它自己的改动里修闸门，而不是绕开它。
- 裁决是 VERIFIED、NOT VERIFIED 或 INCONCLUSIVE。无法判定不算通过。不要藏起一个否定结果。

## 阶段 D：留审计痕迹

用 **show-me-your-work** 技能记录这次运行：一份唯一的 TSV，每个决策一行、每个单元一行，证据是指针链接。figure-it-out 的工作通常足够宏大，值得提交这份痕迹，让评审者在 PR 里能读到；需要展示信心时就提交它。证据优先由提交进仓的脚本产出，这样评审者能重跑。痕迹加 diff，才是让人回来还能信任这份工作的东西。

## 阶段 E：验证并交回

对着真实产品、按阶段 A 的谓词核对整体，而不只是核对验证装置。任何反复出现的纠正，都编码成闸门、lint 规则、检查或脚本，让这次胜利不能悄悄回退（**encode-lessons-in-structure** 原则技能）。

**回复：** 你设计的手册、严格程度与理由、决策痕迹的路径、哪些已按谓词验证过、还有哪些悬着。
