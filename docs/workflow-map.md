# workflow 地图

`workflow/` 技能的索引：谁先谁后、谁被谁调用、哪些还欠着。

状态：**✓ 已实现**（全部见下表，中译 + 本地化完成，可用）· **⏳ 暂缓**（2 个，条件到了再搬）· **❌ 不做**（3 个，已判定不移植；判据见 [`porting-status.md`](porting-status.md)）。

按处境找技能，见 [`workflow/cwl-mode/INDEX.md`](../workflow/cwl-mode/INDEX.md)；这里按技能列它的去向。

## 主干：idea → ship

盘问 → 计划这两步应保持在一个不中断的上下文窗口里；每个 `/cwl-implement` 开新窗口。

| 技能 | 状态 | 做什么 |
|---|---|---|
| `cwl-grill-with-docs` | ✓ | 盘问澄清想法；边盘边把术语写进词汇表、把决策落成 ADR（调 `cwl-grilling` + `cwl-domain-modeling`） |
| `cwl-to-plan` | ✓ | 把对话综合成 spec + 曳光弹 ticket，写入 `docs/workflow/specs/<slug>/`（= 上游 `to-spec` + `to-tickets` 的合并） |
| `cwl-implement` | ✓ | 按 ticket 实现，在约定接缝上调 `cwl-tdd`；收尾调 `cwl-code-review`；不自动提交 |
| `cwl-code-review` | ✓ | 对固定点起的 diff 做两轴评审（标准 / Spec）：标准轴拆正确性与结构两个子智能体、Spec 轴一个，主审合并过滤后另存一份到临时目录。材料来源、提示模板、判断标准、输出格式在 `references/` 下各一份文件；`references/LIGHT.md` 是一遍过的轻装模式 |
| `cwl-pr` | ✓ | 走 PR 时写正文：最小视图（Summary）、前后证据（Evidence）、单行道 / 双行道与爆炸半径（Merge Danger） |
| `cwl-retro` | ✓ | 复盘会话：提的是环境改进（导航、检查、规范），不是代码意见 |
| `cwl-correct` | ✓ | 移植上游 `correct`：把反复犯的错按架构 → 类型 → lint → 测试 → 文档的顺序修掉，每条新检查先在真实历史错误上失败一次；维护「规则 ↔ 执行者」表 |
| `cwl-clean-code` | ✓ | 自写（取材上游 `no-comments` 与《Clean Code》）：实现完成后的整理。三类处理方式——直接删文本、MUST KILL 标出要改形状的、走开报告改行为的。第一条规则是注释（默认没有，五类外部约束放行）；其余按章节查表（重复、死代码、命名、函数形状、错误处理） |
| `cwl-ps-create-verification-skill` | ✓ | 移植上游同名技能，46 行五节，与原文逐节对齐。采访仓库五问 → 生成 `docs/workflow/verify/<名字>/SKILL.md`（Launch / Doctor / Drive / Evidence / Cleanup / Helpers 六节）→ 播种功能地图（README 索引 + 每功能一个文件，四个固定 H2）→ 交付前证明 → 交接保养循环。本地改动只有两处：删 Cursor 适配层、产物路径改到 `docs/workflow/verify/`。附带两份参考：功能地图范文、引擎类项目的驱动方式 |
| `cwl-ps-maintain-verification-skill` | ✓ | 移植上游同名技能：定位目标 → 索引卫生 → 源码普查 → 对账 → 实跑 → 分诊，给出 clean / changed / blocked。编辑范围限于 `docs/workflow/verify/<名字>/`，产品代码不动 |
| `cwl-ps-create-formal-verification-skill` | ✓ | 移植上游同名技能，六节：从代码里选目标（承诺 / 伤到用户 / 测试够不着，选最强的那个）→ 让问题选工具（TLA+ 只是模型检查那一格的默认）→ 什么算好（七条）→ 生成项目本地验证技能（四件可判断的事 + 覆盖记录 + sync commit）→ 交接前先证明它 → 交接。产物落 `docs/workflow/formal/<名字>/`，与驱动手册分开。本地没有 `statechart`，改为直接用 TLC 读结果 |
| `cwl-ps-maintain-formal-verification-skill` | ✓ | 移植上游同名技能：四种结局（in sync / updated / bug / blocked）、四类改动判定、从代码更新不从结果更新、重跑判定、更新 sync commit。核心命题是「旧描述上的通过最危险」 |
| `cwl-ps-statechart` | ✓ | 检查「在状态之间移动」的系统的 TLA+ 模型（产品流程、协议、服务），画成 Mermaid 状态图；报告给出到达每个违反规则节点的最短路径 |
| `implement-spec` | ❌ | 整份 spec 并行实现（每票一个 worktree）——游戏项目禁用 worktree，核心机制不可用，不移植 |

## 匝道：先产生工作，再并入主干

| 技能 | 状态 | 做什么 |
|---|---|---|
| `cwl-wayfinder` | ✓ | 装不进一个会话的迷雾努力：把「决策票据」做成地图逐张解决，出口并入 `cwl-to-plan` |
| `cwl-wayfinder-map-view` | ✓ | 自写：把一张 wayfinder 地图写成判读 JSON，灌进 `TEMPLATE.html` 出一页路线图（分波、现在、依赖连线），落系统临时目录；`render.js` 与票文件对账 |
| `cwl-debug-mode` | ✓ | 自写（替换上游 `diagnosing-bugs`）：先提可证伪的假设，再用项目自己的日志通道插桩取证；复现 → 分析 → 定点修复 → 清场（删探针和临时日志） |
| `cwl-research` | ✓ | 后台智能体查一手来源（官方文档、源码），写一份带引用的 Markdown 笔记 |

## 保养：不是功能开发

| 技能 | 状态 | 做什么 |
|---|---|---|
| `cwl-improve-codebase-architecture` | ✓ | 扫描「加深机会」→ 生成 HTML 报告（写系统临时目录，不进仓）→ 选中后进盘问回路；候选可并入 `cwl-grill-with-docs` |
| `cwl-docs-audit` | ✓ | 自写：文档审计。对给定子目录跑 `check_docs.py`（P0 死链与结构、P1 陈旧差只警告、P2 路径只记录），再按 `DOC-MODES.md` 核对语义漂移，按主题分组出临时报告；只读。另含单篇审（全新上下文子智能体按 `REVIEWER.md` 逐节报） |
| `cwl-docs-revise` | ✓ | 自写：文档修订。定文档根（向上找 `INDEX.md`）→ 事实直接改并给 diff、结构先提案、删除单独确认 → 按内容命名落位、维护 `INDEX.md`、建 `archive/` 与 `deprecated/` 的说明 |

## 旁路与随用

| 技能 | 状态 | 做什么 |
|---|---|---|
| `cwl-prototype` | ✓ | 一次性原型回答一个问题：给人挑的逻辑 / 状态模型（LOGIC）、UI 变体（UI）两个分支 |
| `cwl-ps-architect` | ✓ | 移植 pstack `architect`：写代码前先定形状（Grounded → Sketch → Agree → Implement → Scrap），阶段 B 按 DESIGN-IT-TWICE 自己写 2–3 个候选草图比较取底，按草图填实现 |
| `cwl-ps-unslop` | ✓ | 移植 pstack `unslop`：31 条 AI 腔模式（英文原词加中文对应），另补一节中文特有的高频痕迹；任何给 agent 或人读的文字都适用 |
| `cwl-handoff` | ✓ | 把会话压成交接文档（写系统临时目录），供下个会话拾起；也作 `cwl-prototype` 的出入桥 |
| `cwl-teach` | ✓ | 多会话教学：当前目录即教学工作区（`MISSION.md` / `lessons/*.html` / `learning-records/` / `assets/`），一节课一个 HTML；不在工作项目里跑，另开目录（上游 `teach`，2026-10-19 从 ❌ 改判移植） |
| `cwl-ps-how` | ✓ | 移植 pstack `how`：回答「X 是怎么工作的」，产出概览 / 关键概念 / 流程 / 东西在哪 / 坑的说明；复杂问题拆 2–4 个并行探索子智能体；Critique 模式另起批评者，按评分表找架构问题 |
| `cwl-ps-why` | ✓ | 移植 pstack `why`：回答「X 为什么长这样」，按来源并行派调查者（版本控制与本地文档总是可用，其余按已装 MCP），综合成按 Direct / Supported / Inferred / Speculative / Unknown 分层、逐条带出处的解读；事故与复盘作横切角度 |
| `grill-me` | ❌ | 没有仓库场合的 `cwl-grilling`（3 行路由） |
| `cwl-wait-what` | ✓ | 「没跟上」：把上一条重讲一遍——先给结论，再用短句补上没说出的前提，术语用回词汇表（上游 `wait-what`，2026-10-16 从 ❌ 改判移植） |
| `cwl-ps-never-block` | ✓ | 移植 pstack `principle-never-block-on-the-human`：可逆的活直接做、把结果摆出来让人事后纠正；确认只留给不可逆的动作 |
| `cwl-ps-exhaust-the-design-space` | ✓ | 移植 pstack `principle-exhaust-the-design-space`：没有先例的新交互或架构决定，先做 2–3 个彼此竞争的原型或草图，比较过再定 |
| `cwl-playbooks/` | ✓ | 不是技能，是被技能引用的阶段文档，共 16 份：调查、探针、work-lite、feature、bug-fix、perf、两种取证、重构、视觉一致、写技能、eval、接手、暂停、多阶段计划、开 PR。由 `cwl-sync` 随其余 `cwl-*` 一起安装 |
| `cwl-mode` | ✓ | 干活的规矩，骨架移植 pstack `poteto-mode`：硬规矩、原则索引、自主、子智能体、回复与注释写法，外加 playbook 选择。按处境与环节排的全量清单在 `cwl-mode/INDEX.md`，含阶段之间换窗口与「什么都不用」 |
| `to-questionnaire` | ⏳ | 把「我答不了、得问别人」变成一份问卷 |
| `ask-matt` | ❌ | 路由器：按你的处境推荐用哪个技能（与本文地图重复，不搬） |
| `wizard` | ⏳ | 生成 bash 向导，陪人一步步做只有人能做的操作 |

## 底层：被引用，不主动跑

| 技能 | 状态 | 做什么 |
|---|---|---|
| `cwl-grilling` | ✓ | 设计树盘问，只在用户发起或被 `cwl-grill-with-docs` / `cwl-improve-codebase-architecture` 调用时用 |
| `cwl-domain-modeling` | ✓ | 领域词汇表（`docs/workflow/GLOSSARY.md`）与 ADR 的建立、打磨 |
| `cwl-codebase-design` | ✓ | 深模块词汇：模块 / 接口 / 深度 / 接缝 / 适配器 / 杠杆 / 局部性（含 DEEPENING、DESIGN-IT-TWICE） |
| `cwl-tdd` | ✓ | 红 → 绿循环的参照：好测试、接缝、反模式（含 tests、mocking） |
| `cwl-writing-for-agents` | ✓ | 给 agent 写文档的参考（`cwl-retro` 引它；含 SKILL-MECHANICS） |

## 自写（不属上游分类）

| 技能 | 状态 | 做什么 |
|---|---|---|
| `cwl-direct` | ✓ | 范围明确的任务：先读项目约定，然后直接动手，一次做成正式可用的实现；短板收尾点名，范围变大就升级回主流程。逐步由 `cwl-playbooks/work-lite.md` 承接 |
| `cwl-docs-write` | ✓ | 写文档的规范：先按七种模式定骨架（`DOC-MODES.md`），再按「是什么 / 核心概念 / 一次经过 / 东西在哪」讲清系统，最后查结构、措辞、出处；逐句措辞在 `PROSE.md`（据 pstack `unslop` 与 OpenSpec `writing.md` 合并）。审计与修订按指针读 |
| `cwl-show-me` | ✓ | 用图、代码形状草图把当前话题画出来；HTML 视觉件从 `TEMPLATE.html` 起步（上游原文，已译；模板为自加，风格对齐架构巡检报告） |
| `cwl-sync` | ✓ | 从远端技能库拉最新版本，平铺覆盖到项目级 / 用户级技能目录；旧的 `cwl-*` 先删后换，其他技能不动 |

---

- 技能发现规则与挂载注意（DSH 实测）：见 [`upstream-mirror.md`](upstream-mirror.md)。
- 上游 38 个技能逐个的去向（已移植 / 不做 / 暂缓）：见 [`porting-status.md`](porting-status.md)。
- ⏳ 的对应文件都在 [`reference/mattpocock-skills/`](../reference/mattpocock-skills/) 里，条件到了可直接取用移植；❌ 的不再规划移植。
