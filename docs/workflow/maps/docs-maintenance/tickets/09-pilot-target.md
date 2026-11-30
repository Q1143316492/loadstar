## 问题

在本仓拿哪个子目录跑第一轮端到端试点，验证审计 → 修订 → 落位全流程。

类型：grilling
状态：已解决
阻塞于：03, 04

## 答案

`docs/` 根层的散篇加 `docs/workflow/` 的现有产物：

- `docs/porting-status.md`、`docs/prose-quality-sources.md`、`docs/upstream-mirror.md`、`docs/workflow-map.md`
- `docs/workflow/` 下各技能产物的当前形态

理由：它们本就该由 `INDEX.md` 管；漂移真实存在（技能一改 `workflow-map.md` 就落后）；一轮能做完；`maps/` 下的图片能顺带验证配套文件归名。

`docs/learn-*` 留作第二批：量太大、性质是译文存档，漂移点与本文档库不同。
