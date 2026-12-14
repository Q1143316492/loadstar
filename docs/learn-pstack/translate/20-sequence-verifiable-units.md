## 20 Sequence Verifiable Units

> 译自 `reference/poteto-plugins/pstack/skills/principle-sequence-verifiable-units/SKILL.md`（原文 22 行）。frontmatter 按原样保留并附中译。

**frontmatter**

- `name`: `principle-sequence-verifiable-units`
- `description`: `Apply to multi-step work (sweeps, migrations, runs of similar edits) and to how you stack commits and PRs. Break work into small units that each end in a verifiable state, check each before the next, and order delivery so the sequence proves itself to a reviewer.`（多步工作（清扫、迁移、成批的相似改动）以及你怎么叠 commit 和 PR 时适用。把工作拆成各自终结于可验证状态的小单元，每块验证过了再走下一块，按能让整个过程对评审者自证的方式排列交付。）
- `disable-model-invocation`: `true`

---

# Sequence work into verifiable units

把工作排成一串小单元，每个都终结于一个可检查的状态；当前这个没变绿，就不往下走。同一条纪律在两个高度上运行：你怎么执行，以及你怎么交付。

**为什么：** 在出问题的那个单元处发现的断裂，定位起来便宜。一批改完才发现的断裂，被埋掉了，而且你已经在一个坏掉的地基上继续往上盖。把这些单元排成评审者可以重放的交付顺序，能把「相信我」变成「看着它先红、再绿」。

**执行。** 在一次清扫、迁移或任何成批的相似改动里，每改一处先验证，再开始下一处。绝不把改动攒起来，最后统一验一次。每个单元是一对前后括号：已知良好的状态、一处改动、跑检查、再前进。先 rebase 到干净的主干，让每次检查都对着真实基线测量。用工具批量做改动时，逐单元检查几乎不花成本；照样要跑。

**交付。** 按能证明工作的顺序叠 commit 和 PR。经典的形状是先有失败的测试，再把修复叠上去。第一个单元证明 bug 是真的（红），下一个证明它已解决（绿），评审者因此同时看到问题与证明。其他叙事顺序还有：重构之前先做减法、处理之前先采基线、功能之前先搭脚手架。每个 commit 都能独立落地，整串读起来像一份论证。

**模式：**

- 挑终结于一次检查的最小单元：一次改动加它的测试，或一个能独立站住的 commit。
- 前进之前先验证。每个单元从红到绿，绝不推迟到最后一批。
- 安排单元的顺序，让整串自己建立信心：你执行时如此，评审者读这摞 commit 时也如此。

这是 **prove-it-works** 原则技能（保证每次检查都是真的）在顺序上的补充，也配合 **build-the-lever** 原则技能（让逐单元检查变便宜）。
