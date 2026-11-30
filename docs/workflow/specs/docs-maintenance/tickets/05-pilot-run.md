# 05：端到端试点

**要构建什么：** 在真实文档上跑通整条链：审计 `docs/` 根散篇加 `docs/workflow/` 产物，修订并按内容落位，产出试点根的 `INDEX.md`。这是三个技能第一次一起对真实漂移生效。

**阻塞于：** 03、04

- [ ] 对试点范围跑 `/cwl-docs-audit`，报告成形：按主题分组、每份一行、列出未覆盖主题
- [ ] 报告暴露的真实漂移被修订：至少处理 `docs/workflow-map.md` 与技能表、`porting-status.md` 中与当前技能库不符的说法
- [ ] 试点根生成 `INDEX.md`，四栏齐全，条目数与实际文档数一致
- [ ] `archive/`、`deprecated/` 按需建立，含说明性 `README.md`
- [ ] 移动过的文档相对链接可打开；范围内旧路径 0 命中
- [ ] `docs/workflow/AGENTS.md` 的目录清单补上 `INDEX.md`、`archive/`、`deprecated/`
- [ ] 审计与修订过程中记下不顺的地方，回写 spec 或地图的「尚未明确」
- [ ] 跑完 `git status` 检查改动范围符合预期，提交留给用户
