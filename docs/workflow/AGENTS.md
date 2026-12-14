# 工作流约定

本目录存放本项目的工作流产物。调用 `cwl-` 技能读写这里之前，先读完这份文件——这里记着本项目的特色做法。

## 目录

- [`../INDEX.md`](../INDEX.md) —— 文档总索引：现行文档一行一份，归档与废弃不列入（`cwl-docs-revise` 维护；`cwl-docs-audit` 先读它）。
- `../archive/` —— 归档：仍有价值但还没整理好的文档，仅供追溯，不作参考（`cwl-docs-revise` 建）。
- `../deprecated/` —— 废弃：大概率可删但还没想好内容搬去哪的文档，同上（`cwl-docs-revise` 建）。
- `specs/<slug>/` —— 计划产物：`spec.md` 加 `tickets/<NN>-<slug>.md`（`cwl-to-plan`）。
- `spec-lite/<任务slug>.md` —— 一次性清单：「要做」与「验收」两列，小任务三五条、大任务按需（`cwl-direct` 写，`cwl-code-review` 读）。任务完成即删，不留档。
- `cwl-debug/<run-id>.log` —— 调试探针的输出（`cwl-debug-mode` 写）。每次调试一个文件，收尾删掉。
- `maps/<地图名>/` —— 决策地图：`map.md` 加 `tickets/<NN>-<slug>.md` 与 `research/<名字>.md`（`cwl-wayfinder`）。
- `verify/<名字>/` —— 验证手册：`SKILL.md` 加 `features/` 功能地图与驱动助手（`cwl-ps-create-verification-skill` 写，`cwl-ps-maintain-verification-skill` 读）。
- `formal/<名字>/` —— 形式化验证：`SKILL.md` 加模型（TLA+ 等）、配置与一条命令的检查脚本（`cwl-ps-create-formal-verification-skill` 写，`cwl-ps-maintain-formal-verification-skill` 读）。
- `adr/NNNN-slug.md` —— 架构决策记录（`cwl-domain-modeling`）。
- `GLOSSARY.md` —— 领域词汇表；多上下文时用 `GLOSSARY-MAP.md` 指向 `glossary/<上下文>.md`（`cwl-domain-modeling`）。
- `PREFERENCES.md` —— 项目的执行偏好（`cwl-direct` 读取）；没有就不建，格式见该技能的 `PREFERENCES-FORMAT.md`。
- `CODING_STANDARDS.md` —— 编码标准（`cwl-code-review` 读取）；没有就不建，格式见该技能的 `references/CODING-STANDARDS-FORMAT.md`。

## 约定

- **先 spec，后 ticket。** ticket 只能从 spec 推；spec 没覆盖的决定先回写 spec。
- **不自动提交。** 实现完把改动概要与建议的提交信息报告给用户，提交由用户做。
- **所有 Markdown 是严格 UTF-8、无 BOM。** 用 PowerShell 改含中文的文件时，不要用 `Set-Content` / `Out-File -Encoding UTF8`（会写成 ANSI 或加 BOM），用 `[System.IO.File]::WriteAllText($p, $txt, (New-Object System.Text.UTF8Encoding($false)))`。
- **术语沿用本仓既有词汇**：`ticket`、`地图`、`接缝`、`曳光弹`、`钉住`。不要擅自换词（例如改成 `slices` 或「需求」）——词的问题先问，别动手。
- **产物写决策，不写易变细节。** 不写行号、不贴工作 demo 的完整代码；只有某个代码片段精确编码了一项决策（状态机、schema、类型形状）时才内联，并注明它来自原型。
- **技能本体在仓库根的 `workflow/`**，目录名与 frontmatter 的 `name` 一致（`cwl-<名字>`）；跨技能引用一律用这个英文名。
