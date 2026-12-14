# pstack 译文

本目录是 `reference/poteto-plugins/` 的逐篇中译，编号与 [`READING-pstack.md`](../READING-pstack.md) 的读序一一对应；pstack 之外的技能按名字命名。

## 已有译文

- `02-poteto-mode.md` —— `pstack/skills/poteto-mode`（只译 `SKILL.md`，16 份 `playbooks/` 未译）
- `04-laziness-protocol.md` —— `pstack/skills/principle-laziness-protocol`
- `11-exhaust-the-design-space.md` —— `pstack/skills/principle-exhaust-the-design-space`
- `13-boundary-discipline.md` —— `pstack/skills/principle-boundary-discipline`
- `14-type-system-discipline.md` —— `pstack/skills/principle-type-system-discipline`
- `18-prove-it-works.md` —— `pstack/skills/principle-prove-it-works`
- `20-sequence-verifiable-units.md` —— `pstack/skills/principle-sequence-verifiable-units`
- `21-guard-the-context-window.md` —— `pstack/skills/principle-guard-the-context-window`
- `playbook-refactoring.md` —— `pstack/skills/poteto-mode/playbooks/refactoring.md`（「行为不变、只改结构」的改动流程）
- `playbook-perf-issue.md` —— `pstack/skills/poteto-mode/playbooks/perf-issue.md`（先量后改、按基线比对性能）
- `22-never-block-on-the-human.md` —— `pstack/skills/principle-never-block-on-the-human`
- `24-architect.md` —— `pstack/skills/architect`（只译 `SKILL.md`，`references/` 未译）
- `25-interrogate.md` —— `pstack/skills/interrogate`（含全部四份 `references/` 译文：reviewer-prompt、rubric、lead-judgment、code-quality-review）
- `26-arena.md` —— `pstack/skills/arena`
- `27-how.md` —— `pstack/skills/how`（只译 `SKILL.md`，`references/` 未译）
- `28-why.md` —— `pstack/skills/why`（只译 `SKILL.md`，`references/` 未译）
- `29-figure-it-out.md` —— `pstack/skills/figure-it-out`
- `30-show-me-your-work.md` —— `pstack/skills/show-me-your-work`（含附录：决策日志表头与 `scripts/log.sh`）
- `31-tdd.md` —— `pstack/skills/tdd`
- `32-reflect.md` —— `pstack/skills/reflect`（只译 `SKILL.md`，四份 `references/` 未译）
- `33-unslop.md` —— `pstack/skills/unslop`
- `35-automate-me.md` —— `pstack/skills/automate-me`
- `verify-this.md` —— `cursor-team-kit/skills/verify-this`

## 翻译约定

- 正文一律中译；**代码块、文件路径、标识符、命令、frontmatter 字段名与值、URL、标签字符串、`<...>` 占位符按英文原样保留**。
- 术语首次出现时保留英文原词，形如「接缝（`seam`）」，之后统一用中译。**原文明写的关键短句（尤其是原则名、加粗的祈使句）在正文里原样保留英文**，中文解释紧跟其后。
- 每篇首行是 `## <编号> <名称>`，第二行注明源文件路径与原行数。
- 只做翻译，不加注解、不写按语、不做评论。
