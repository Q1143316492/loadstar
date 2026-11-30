# docs-maintenance — 文档维护工作流

## 目的地

已出口到 [`docs/workflow/specs/docs-maintenance/spec.md`](../../specs/docs-maintenance/spec.md)：五张曳光弹 ticket，从 `cwl-docs-write` 升级开始。本地图此后只作索引，施工以 spec 的 ticket 为准。

原始目的地记录如下：一份可执行的 spec，交付三个主动触发的技能，合起来是一套「指定子目录 → 审计 → 修订」的文档维护流程：

- `cwl-docs-audit`：只读。扫描用户给的子目录，按文档模式核对事实，出临时报告。
- `cwl-docs-revise`：按报告修订——改正失效事实、合并重复、归档 / 废弃、把文档按内容命名落位、更新索引。
- `cwl-docs-write`：格式与文档模式的权威（由 `cwl-doc-writing` 改名升级）。

终点状态：文档按内容命名落在主题目录里，描述与事实源一致；`INDEX.md` 一行一份，能看出哪份还没整理过。

## 备注

- 领域：文档漂移维护。全部主动触发，不做被动 / 后台维护。
- 目标场景：用户自己维护的文档（公司仓库居多）；本仓是开发与试点环境。
- 每次运行由用户指定子目录，不按文档量设计。
- 用户不熟的领域先给产物再问：取舍写进产物并标明是谁定的。
- 参考：OpenSpec 的 `write-openspec-docs` + `verify-openspec-docs` 双技能、现有 `cwl-doc-writing`。
- 出口：并入 `cwl-to-plan` 变成可执行计划。
- 视觉概览：[`artifacts/docs-skills.html`](artifacts/docs-skills.html)——三个技能的流水线、各自维护什么、试点结果。

## 已定决策

- [三个技能的切分](tickets/01-skill-split.md)：审计只读、修订写、写作管格式；全部主动触发
- [文档模式](tickets/02-doc-modes.md)：现状参考、操作指南、决策记录、过程记录、术语表、索引
- [审计契约](tickets/03-audit-contract.md)：输入是用户给的子目录，输出是临时报告；脚本检查加语义核对
- [修订契约](tickets/04-revise-contract.md)：事实直接改并给 diff；结构先提案；删除单独确认；按内容命名落位；`INDEX.md` 一行一份
- [模式骨架](tickets/05-research-mode-skeletons.md)：六种模式各有最小骨架与审计报错项；一份文档只服务一个模式；结构 / 文字 / 事实三审分工
- [漂移检查](tickets/06-research-drift-tooling.md)：自写 Python 标准库单文件脚本；P0 链接与结构、P1 陈旧差只警告、P2 路径只记录；探测不到 Python 就退回人工
- [落地规则](tickets/07-landing-rules.md)：文件名英文 kebab-case、标题中文；主题目录按审计分组临时定；`INDEX.md` 四栏只收现行文档；文档根向上找 `INDEX.md`
- [写作技能吸收](tickets/08-doc-writing-absorption.md) 与 [试点目标](tickets/09-pilot-target.md)：`cwl-docs-write` 管结构 / 模式 / 措辞三类规则，骨架外置到 `DOC-MODES.md`；审稿流程挪进审计技能；试点取 `docs/` 根散篇加 `docs/workflow/` 产物
- 三审收成两审：`cwl-docs-write` 是规则权威（结构、模式骨架、措辞），`cwl-docs-audit` 只执行——按规则查、核对事实，规则不在审计里复写。审计因此有两种审：读目录审（扫描 + 事实核对）与读单稿审（全新上下文逐节报），共用同一份规则指针

## 尚未明确

- 一个仓库里有多个文档根（每个模块一个 `docs/`）时，台账怎么合并：初版各自独立，等真遇到再定。
- 审计报告里「建议归档 / 废弃」与修订阶段的批准节奏如何衔接，取决于试点结果。
- 未切片主题：第一版不做，只在**提醒**处记录「本切面还有哪些主题未审」，避免「一轮干净」被误读。它何时升级成正式切面，取决于试点中看到一次要审的主题规模。

## 试点记录（2026-12-01）

试跑范围：`docs/` 根层四篇加 `docs/workflow/`。

- 检查脚本首跑 34 条 P0，其中 30 条是自己误报：链接文字里的行内代码被当空白、HTML 注释里的模板示例被当真链接、P2 不按上级目录解析。三处已修，夹具改为单测。
- 真漂移 4 条，全是链接深度写错或指向已搬迁的原型（`agent-hook/` → `agent/`），已修。
- 语义漂移 3 处：README 与地图里的技能计数过期（27 → 实际 36）、`porting-status.md` 声称「另有 5 个非 matt 技能」、`cwl-statechart` 三个索引都没登记。计数改为不再复写，`cwl-statechart` 已补登记。
- 仍未决：`docs/upstream-mirror.md` 被判为陈旧（P1），提议归档；`docs/prose-quality-sources.md` 标为待整理。
- 落地两条新规则，已写进 `cwl-docs-revise`：`maps/<名字>/` 与 `specs/<名字>/` 在索引里以 `map.md`、`spec.md` 各占一行，`tickets/` 从属；测试夹具放隐藏目录 `tests/.fixtures/`，避免被当真实文档。
- P2 在试点上仍是 100 条量级（事件名、API 路径），默认只记录、不进报告；审计需要时按主题过滤。

## 超出范围

- 被动 / 后台自动维护：用户只要主动触发。
- `docs/learn-*` 译文的内容质量（翻译与读物本身的问题，不是文档维护）。
- 公司仓库的批量铺开：先在本仓跑通。
