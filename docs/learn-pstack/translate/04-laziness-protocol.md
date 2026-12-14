## 04 Laziness Protocol

> 译自 `reference/poteto-plugins/pstack/skills/principle-laziness-protocol/SKILL.md`（原文 17 行）。frontmatter 按原样保留并附中译。

**frontmatter**

- `name`: `principle-laziness-protocol`
- `description`: `Apply when refactoring, evaluating diff size, or tempted to add abstractions, layers, or signal threading. Bias toward deletion and the smallest change that solves the problem.`（重构、掂量一个 diff 该多大，或动了加抽象、加层、加信号透传的念头时适用。偏向删除，以及解决这个问题的最小改动。）
- `disable-model-invocation`: `true`

---

# Laziness Protocol

写代码对你来说很便宜，所以过度工程很容易发生。借一位人类维护者的疲劳感来对抗它。用最少的代码与复杂度，争取最大的结果。

- **偏向删除（Prefer deletion）。** 被要求重构或改进时，先找能删的，再找能加的。
- **保持扁平层级（Maintain a flat hierarchy）。** 避开深抽象。回答一个问题要穿过三个以上文件或层，就把它压平。
- **合并决定（Consolidate decisions）。** 同一个选择不在几处重复。把它收到一个真相来源背后，结果作为简单标志往下传。
- **最小化 diff（Minimize the diff）。** 做解决问题的最小改动。更少的行胜过「优雅」的样板。
- **质疑透传（Question the threading）。** 任务要求把一个新信号穿过类型、schema、流水线或类似的层时，停下，找更直接的路径。

**最高指令：** 一位人类开发者会觉得维护起来精疲力竭的代码，就是坏方案。懒一点。保持简单。
