# 文档索引

覆盖 `docs/` 根层与 `docs/workflow/` 下的现行文档；`docs/learn-*`、`reference/`、`agent/` 不在其内。

状态：`已整理` = 事实已核对；`待整理` = 尚未核对或去向未定。

| 文档 | 一句话 | 模式 | 状态 |
|---|---|---|---|
| [porting-status.md](porting-status.md) | mattpocock 38 个上游技能逐个的移植去向 | 过程记录 | 已整理 |
| [review-comparison.md](review-comparison.md) | 评审流程给执行评审的 AI 下了哪些指令：看什么、怎么报、不报什么、谁定夺 | 对照 | 已整理 |
| [prose-quality-sources.md](prose-quality-sources.md) | 文档文风的素材来源与摘录 | 现状参考 | 待整理 |
| [upstream-mirror.md](upstream-mirror.md) | DSH 技能发现规则的实测记录 | 过程记录 | 待整理 |
| [workflow-map.md](workflow-map.md) | 技能库的分组索引：主干、匝道、保养、旁路、底层 | 索引 | 已整理 |
| [workflow/AGENTS.md](workflow/AGENTS.md) | `docs/workflow/` 的目录约定与本项目特色做法 | 索引 | 已整理 |
| [workflow/GLOSSARY.md](workflow/GLOSSARY.md) | 领域词汇表 | 术语表 | 已整理 |
| [workflow/maps/agent-hook/map.md](workflow/maps/agent-hook/map.md) | 桌宠预警的决策路线 | 过程记录 | 已整理 |
| [workflow/maps/agent-monitor/map.md](workflow/maps/agent-monitor/map.md) | 把桌宠与 wo-agent 合进一个仓库的决策路线 | 过程记录 | 已整理 |
| [workflow/maps/docs-maintenance/map.md](workflow/maps/docs-maintenance/map.md) | 文档维护工作流的决策路线，已出口到 spec | 过程记录 | 已整理 |
| [workflow/maps/pet-brain/map.md](workflow/maps/pet-brain/map.md) | 给桌宠接大脑的决策路线 | 过程记录 | 待整理 |
| [workflow/maps/reading-companion/map.md](workflow/maps/reading-companion/map.md) | 逐行读陌生开源库的读法与工具 | 过程记录 | 待整理 |
| [workflow/maps/remote-agent-control/map.md](workflow/maps/remote-agent-control/map.md) | 从移动端调用本机 Agent 环境，已收尾 | 过程记录 | 已整理 |
| [workflow/maps/remote-agent-control/panorama.md](workflow/maps/remote-agent-control/panorama.md) | 从移动端调用本机 Agent 环境的候选方案全景 | 现状参考 | 待整理 |
| [workflow/specs/docs-maintenance/spec.md](workflow/specs/docs-maintenance/spec.md) | 三个文档维护技能（audit / revise / write）的计划 | 过程记录 | 已整理 |
| [workflow/specs/workflow-guardrails/spec.md](workflow/specs/workflow-guardrails/spec.md) | 机械检查、研究落盘与权限静默的计划 | 过程记录 | 待整理 |
| [workflow/verify/pet/SKILL.md](workflow/verify/pet/SKILL.md) | 桌宠的回归验证手册：起隔离实例、驱动、取证 | 现状参考 | 已整理 |
| [workflow/formal/pet-turn/SKILL.md](workflow/formal/pet-turn/SKILL.md) | 桌宠「一轮」生命周期性质的 TLA+ 检查 | 现状参考 | 已整理 |

## 维护规则

- `maps/<名字>/`、`specs/<名字>/` 各以 `map.md`、`spec.md` 占一行，其下 `tickets/`、`research/` 从属，不逐票登记。
- 归档与废弃不进本表；两处各放一份说明性质的 `README.md`，尚未建立，第一份文档落位时创建。
- 只增删改受影响的行，已有的正确行不动。
