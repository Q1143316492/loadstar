# 01：cwl-docs-write 升级

**要构建什么：** `cwl-docs-write` 取代 `cwl-doc-writing`，成为结构、模式骨架、措辞三类规则的唯一权威。用户输入 `/cwl-docs-write` 时，主文件给出写作规则并指向 `DOC-MODES.md`；审计与修订技能按指针读它，不复制规则。审稿流程从写作技能移出，留给审计。

**阻塞于：** 无（可立即开始）

- [ ] 技能目录与 frontmatter `name` 从 `cwl-doc-writing` 改为 `cwl-docs-write`
- [ ] 新增兄弟文件 `DOC-MODES.md`：六种模式各含用途、辨认标志、必需节、应省略内容、审计报错项，另含跨模式通用规则
- [ ] 主文件用一行指针抵达 `DOC-MODES.md`；模式骨架不在主文件复写
- [ ] 原「审一篇已写完的稿」一节连同子智能体提示模板从写作技能移出，留给 03 承接
- [ ] 主文件删去「审读」相关的流程描述，只留规则与「写之前读什么」
- [ ] README 技能表与自写列表、`docs/workflow-map.md` 自写表、`cwl-ask` 路线图 / 速查 / 旁路、`docs/porting-status.md` 的旧名一并更新
- [ ] 全仓 grep 旧名，除 `docs/learn-*` 与 `reference/` 的历史译名外 0 命中
- [ ] 文件为 UTF-8 无 BOM
