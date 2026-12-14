# lodestar

自己的 AI 编码工作流技能库：覆盖「想法 → 计划 → 实现 → 评审 → 交付」，以及盘问、调试、调研、教学等旁路。

装上之后手打 `/cwl-mode` 按它的方式干活。用哪个技能按处境查 [`workflow/cwl-mode/INDEX.md`](workflow/cwl-mode/INDEX.md)。

## 来自哪里

- **主体**：[mattpocock/skills](https://github.com/mattpocock/skills)（`@ 49dd158`，原样导入基线见提交 `010369f`），之后做了中译与本地化——去掉 tracker 依赖，规划产物写本地 `docs/workflow/specs/`。
- **外来技能**：`cwl-show-me` 来自 [humanlayer/skills](https://github.com/humanlayer/skills)（已译，并另配 HTML 模板；`cwl-pr` 的 Summary 视觉菜单亦取自该技能）。
- **自写**：`cwl-mode`（入口，骨架移植 pstack `poteto-mode`）、`cwl-debug-mode`、`cwl-direct`、`cwl-docs-write`（据 pstack `unslop` 与 OpenSpec `writing.md` 合并）。
- **参考存档**：[`reference/`](reference/) 存着四套上游库的只读快照（mattpocock / openspec / superpowers / poteto-plugins，版本 pin 见其 [`README.md`](reference/README.md)），供取材用。poteto 那份已裁剪，只留 41 篇与通用工作流相关的技能。

桌宠项目已整体拆到独立仓库 `lodestar-pet`，包括操作说明；本仓库不再包含桌宠代码或技能，克隆本仓库不再需要 `--recursive`。

## 安装

**装哪一级，先问用户，不要替用户选**：项目目录只对当前项目生效、通常随项目进版本控制；用户目录对所有项目生效，不进任何项目仓库。

日常安装与更新都交给 [`cwl-sync`](workflow/cwl-sync/SKILL.md)：它从远端拉最新技能，平铺覆盖到项目级或用户级技能目录，先删后换（技能库里移除的技能也会跟着消失），其他技能不动。各 agent 的技能根路径、`.agents/skills/` 这个跨 runtime 通用位置的取舍，都在那个技能里。

唯一要记的约定：技能目录必须**平铺**为 `<技能根>/cwl-<名字>/SKILL.md`，不要整个搬 `workflow/`，也不要再套一层分类目录。

不想重复同步、想跟着本仓库实时更新时，用符号链接或目录联接代替复制（Windows 目录联接的注意事项见 [`docs/upstream-mirror.md`](docs/upstream-mirror.md)）。

装完手打 `/cwl-mode` 验证：它能按处境把活接到一个具体技能上。

## 技能

技能目录统一带 `cwl-` 前缀（命名空间，避免与其他环境的同名技能冲突）。「怎么调」一列：**手打**只能由你输入名字触发，**模型可触发**也可能由模型自己带上。技能之间的关系（主干 / 匝道 / 保养 / 底层）以及暂缓与不做的项，见 [`docs/workflow-map.md`](docs/workflow-map.md)。

| 技能 | 是什么 | 怎么调 |
|---|---|---|
| [`cwl-mode`](workflow/cwl-mode/SKILL.md) | 干活的规矩：硬规矩、原则、playbook 选择、自主边界、子智能体、回复与注释写法；按处境查哪个技能见 [INDEX.md](workflow/cwl-mode/INDEX.md) | 手打 |
| [`cwl-direct`](workflow/cwl-direct/SKILL.md) | 范围明确的任务：读项目约定 → 写一份一次性清单（要做 / 验收）→ 直接做成正式实现；不需要盘问与计划。逐步由 `cwl-playbooks/work-lite.md` 承接 | 手打 |
| [`cwl-ps-never-block`](workflow/cwl-ps-never-block/SKILL.md) | 可逆的活直接做，把结果摆出来让人事后纠正；确认只留给不可逆的动作（移植 pstack `principle-never-block-on-the-human`） | 模型可触发 |
| [`cwl-ps-exhaust-the-design-space`](workflow/cwl-ps-exhaust-the-design-space/SKILL.md) | 没有先例的新交互或架构决定：先做 2–3 个彼此竞争的原型或草图，比较过再定（移植 pstack `principle-exhaust-the-design-space`） | 模型可触发 |
| [`cwl-playbooks/`](workflow/cwl-playbooks/README.md) | 被技能引用的分阶段文档，不是技能：调查、探针、work-lite、feature、bug-fix、perf、取证、重构、视觉一致、写技能、eval、接手、暂停、多阶段计划、开 PR，共 16 份 | 指针抵达 |
| [`cwl-grill-with-docs`](workflow/cwl-grill-with-docs/SKILL.md) | 盘问澄清想法；边盘边产出词汇表与 ADR | 手打 |
| [`cwl-to-plan`](workflow/cwl-to-plan/SKILL.md) | 把对话综合成 spec + 曳光弹 ticket，写入 `docs/workflow/specs/<slug>/` | 手打 |
| [`cwl-implement`](workflow/cwl-implement/SKILL.md) | 按 ticket/spec 实现（调 `cwl-tdd`）；收尾调 `cwl-code-review`；不自动提交 | 手打 |
| [`cwl-code-review`](workflow/cwl-code-review/SKILL.md) | 对固定点起的 diff 做两轴评审（标准 / Spec），发现带严重度与依据，主审四档过滤后另存临时目录 | 模型可触发 |
| [`cwl-pr`](workflow/cwl-pr/SKILL.md) | 写 PR 正文：最小视图（Summary）/ 前后证据（Evidence）/ 合并风险（Merge Danger） | 模型可触发 |
| [`cwl-retro`](workflow/cwl-retro/SKILL.md) | 复盘会话，给环境改进建议 | 手打 |
| [`cwl-correct`](workflow/cwl-correct/SKILL.md) | 把 agent 反复犯的错从文档搬到架构 / 类型 / lint / 测试，每条新检查先在真实历史错误上证明会失败 | 手打 |
| [`cwl-clean-code`](workflow/cwl-clean-code/SKILL.md) | 实现完成后整理一遍：注释、重复、死代码、命名、函数形状，按《Clean Code》判据；改形状的标 MUST KILL 停下报告 | 手打 |
| [`cwl-ps-create-verification-skill`](workflow/cwl-ps-create-verification-skill/SKILL.md) | 给项目生成验证手册（`docs/workflow/verify/<名字>/`）：启动 / 体检 / 驱动 / 取证 / 清理，外加功能地图 | 手打 |
| [`cwl-ps-maintain-verification-skill`](workflow/cwl-ps-maintain-verification-skill/SKILL.md) | 保养验证手册：每功能从源码覆盖一遍、实跑一遍，区分漂移与回归 | 手打 |
| [`cwl-ps-create-formal-verification-skill`](workflow/cwl-ps-create-formal-verification-skill/SKILL.md) | 找出「承诺最重、测试最够不着」的代码，选合适的验证工具验一条性质，产物落 `docs/workflow/formal/<名字>/` | 手打 |
| [`cwl-ps-maintain-formal-verification-skill`](workflow/cwl-ps-maintain-formal-verification-skill/SKILL.md) | 代码变了之后把形式化验证拉回同步：判漂移还是真 bug，管 sync commit | 手打 |
| [`cwl-ps-statechart`](workflow/cwl-ps-statechart/SKILL.md) | 检查「在状态之间移动」的系统的 TLA+ 模型并画成 Mermaid 状态图；报告给出到达每个违规节点的最短路径 | 手打 |
| [`cwl-wayfinder`](workflow/cwl-wayfinder/SKILL.md) | 大块迷雾努力：把决策 ticket 画成地图逐张解决，出口并入 `cwl-to-plan` | 手打 |
| [`cwl-wayfinder-map-view`](workflow/cwl-wayfinder-map-view/SKILL.md) | 把一张 wayfinder 地图画成一页路线图（谁挡着谁、现在做哪张），输出到系统临时目录 | 手打 |
| [`cwl-debug-mode`](workflow/cwl-debug-mode/SKILL.md) | 调试模式：提假设 → 用项目日志插桩 → 复现取证 → 定点修复 → 清场 | 手打 |
| [`cwl-research`](workflow/cwl-research/SKILL.md) | 后台查一手来源（文档、源码），写一份带引用的 Markdown 笔记 | 模型可触发 |
| [`cwl-improve-codebase-architecture`](workflow/cwl-improve-codebase-architecture/SKILL.md) | 扫描「加深机会」→ 生成 HTML 报告 → 选中后进盘问回路 | 手打 |
| [`cwl-docs-audit`](workflow/cwl-docs-audit/SKILL.md) | 审计文档：跑机械检查（死链、缺失路径、陈旧差）→ 按模式核对语义漂移 → 按主题分组出临时报告；只读，可审单稿 | 手打 |
| [`cwl-docs-revise`](workflow/cwl-docs-revise/SKILL.md) | 按报告修订文档：事实直接改并给 diff，结构先提案，删除单独确认；按内容命名落位、维护 `INDEX.md` | 手打 |
| [`cwl-ps-how`](workflow/cwl-ps-how/SKILL.md) | 解释一个子系统怎么工作（概览 / 关键概念 / 流程 / 东西在哪 / 坑）；复杂问题拆并行探索子智能体，另含架构批评模式 | 模型可触发 |
| [`cwl-ps-why`](workflow/cwl-ps-why/SKILL.md) | 回答「为什么长这样」：按来源并行派调查者（版本控制、PR、工单、本地 spec 与 ADR），综合成按置信度分层、逐条带出处的解读（移植 pstack `why`） | 模型可触发 |
| [`cwl-prototype`](workflow/cwl-prototype/SKILL.md) | 一次性原型回答一个问题：给用户挑的逻辑 / UI 版本 | 模型可触发 |
| [`cwl-ps-architect`](workflow/cwl-ps-architect/SKILL.md) | 写代码前先定形状：勾类型、签名、模块边界，写出几个候选草图比较后选一个做底，按草图填实现；实现证明草图错了就推倒（移植 pstack `architect`） | 模型可触发 |
| [`cwl-ps-unslop`](workflow/cwl-ps-unslop/SKILL.md) | 去掉文字里的 AI 腔：31 条模式加中文特有的高频痕迹，换成具体的动作、事实或数字（移植 pstack `unslop`） | 模型可触发 |
| [`cwl-handoff`](workflow/cwl-handoff/SKILL.md) | 把会话压成交接文档（写系统临时目录），供下个会话拾起 | 手打 |
| [`cwl-teach`](workflow/cwl-teach/SKILL.md) | 多会话教学：把当前目录当有状态的教学工作区，一节课一个 HTML | 手打 |
| [`cwl-wait-what`](workflow/cwl-wait-what/SKILL.md) | 上一条没跟上：重讲一遍——先给结论，再补上没说出的前提 | 手打 |
| [`cwl-what-are-you-even-doing`](workflow/cwl-what-are-you-even-doing/SKILL.md) | 用户质疑时停下来：用户的目标、为什么被反复纠正、下一阶段做什么，等你确认再动手 | 手打 |
| [`cwl-grilling`](workflow/cwl-grilling/SKILL.md) | 用户发起的盘问：设计树逐轮追问到问透（被 `cwl-grill-with-docs` 调用，也可直接用） | 模型可触发 |
| [`cwl-domain-modeling`](workflow/cwl-domain-modeling/SKILL.md) | 建立、打磨领域词汇表（`docs/workflow/GLOSSARY.md`）与 ADR | 模型可触发 |
| [`cwl-tdd`](workflow/cwl-tdd/SKILL.md) | 红 → 绿循环的参照：好测试、接缝、反模式 | 模型可触发 |
| [`cwl-codebase-design`](workflow/cwl-codebase-design/SKILL.md) | 深模块词汇：模块 / 接口 / 深度 / 接缝 / 适配器 / 杠杆 / 局部性 | 模型可触发 |
| [`cwl-writing-for-agents`](workflow/cwl-writing-for-agents/SKILL.md) | 给 agent 写文档（技能、`AGENTS.md`）的参考 | 模型可触发 |
| [`cwl-show-me`](workflow/cwl-show-me/SKILL.md) | 用图与代码形状草图把当前话题画出来 | 手打 |
| [`cwl-docs-write`](workflow/cwl-docs-write/SKILL.md) | 写文档前先读：先按模式定骨架（见 `DOC-MODES.md`），再让结构扫得到答案、措辞去掉空话 | 手打 |
| [`cwl-sync`](workflow/cwl-sync/SKILL.md) | 从远端技能库拉最新版本，平铺覆盖到项目级 / 用户级技能目录（先删后换） | 手打 |

维护者材料（设计笔记、尝试记录、上游译文、移植台账）都在 [`docs/`](docs/)。暂不使用、但还没定要不要删的技能退役到 [`archive/`](archive/)，不参与同步。
