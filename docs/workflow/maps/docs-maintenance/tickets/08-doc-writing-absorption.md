## 问题

`cwl-doc-writing` 如何变成 `cwl-docs-write`：保留哪些内容、弃哪些、模式骨架放主文件还是兄弟文件、改名波及的引用有哪些。

类型：grilling
状态：已解决
阻塞于：01, 05

## 答案

- 改名 `cwl-doc-writing` → `cwl-docs-write`，规则范围扩到「结构 + 模式骨架 + 措辞」，它是这三类规则的唯一权威。
- 「审一篇已写完的稿」整节挪进 `cwl-docs-audit`，成为它的「读单稿审」方式；写作技能只留规则与「写之前读什么」。
- 模式骨架放兄弟文件 `DOC-MODES.md`，主文件用指针抵达；每条骨架只在那一处定义。
- 审稿的子智能体提示模板一并搬进审计技能，写成兄弟文件 `REVIEWER.md`。
- 引用波及：`README.md` 第 11 行与技能表、`docs/workflow-map.md` 的「自写」表、`workflow/cwl-ask/SKILL.md` 的路线图 / 速查 / 旁路小节、`docs/porting-status.md` 第 30 行。这四处随改名一并更新；`docs/learn-*` 与 `reference/` 里的历史译名保留原样。
