# 技能清单与文件布局

`workflow/` 下全部技能的逐条说明。`cwl-mode` 只写「哪个环节走哪条路」；这里是查全量、看每个技能到底做什么用的地方。

「怎么调」一列：**模型** = 我自己能带上；**手打** = 要用户输入名字启动，我只能建议。标「手打」的技能不能通过 Skill 工具调用。

## 0. 入口

- `cwl-mode`（手打）—— 本工作流的入口与规矩：按环节指路，另含原则索引、自主边界、子智能体、回复与注释写法。

## 1. 想清楚

- `cwl-grill-with-docs`（手打）—— 持续盘问，磨利一份计划或设计，边走边产出 ADR 与词汇表。
- `cwl-wayfinder`（手打）—— 一大块装不进一个会话的迷雾努力：画成决策票据地图逐张解，出口并回 `cwl-to-plan`。
- `cwl-wayfinder-map-view`（手打）—— 地图票据太多时画成一页路线图：谁挡着谁、现在做哪张。
- `cwl-grilling`（模型）—— 盘问原语：就一份计划、决策或想法追问到问透。只在用户发起盘问、或被 `cwl-grill-with-docs` 调用时用，不主动开始访谈。
- `cwl-domain-modeling`（模型）—— 建立、打磨领域词汇表（`docs/workflow/GLOSSARY.md`）与 ADR。给新概念命名、术语含糊、发现两个词指同一件事时自动触发，遇到就顺手写下来。

## 2. 调查

- `cwl-how`（模型）—— 解释一个子系统怎么工作：概览 / 关键概念 / 流程 / 东西在哪 / 坑；复杂问题拆并行探索子智能体。
- `cwl-why`（模型）—— 回答「为什么长这样」：并行调查版本控制、PR、工单、本地 spec 与 ADR，产出按置信度分层、逐条带出处的解读。
- `cwl-research`（模型）—— 后台查一手来源（官方文档、源码），写一份带引用的 Markdown 笔记。
- `cwl-playbooks/investigation.md` —— 不是技能：四类只读问题（怎么工作 / 为什么 / 确定吗 / 选哪个）的路由表。
- `cwl-playbooks/probe.md` —— 不是技能：agent 为回答自己的事实问题写一次性代码，跑出答案就结束。

## 3. 定形状

- `cwl-architect`（模型）—— 写代码前先定形状：勾类型、签名、模块边界，并行探索候选设计，按草图填实现；实现证明草图错了就推倒。设计有争议时走可选的多镜头设计评审。
- `cwl-prototype`（模型）—— 一次性原型：做几版给用户挑（逻辑 / UI）。
- `cwl-ps-exhaust-the-design-space`（模型）—— 没有先例的新交互或架构决定：先做 2–3 个彼此竞争的原型或草图，比较过再定。
- `cwl-codebase-design`（模型）—— 深模块的共享词汇：模块、接口、深度、接缝、适配器、杠杆、局部性。
- `cwl-improve-codebase-architecture`（手打）—— 扫描代码库找加深机会，出 HTML 报告，然后就选中那一个盘问到底。

## 4. 计划

- `cwl-to-plan`（手打）—— 把当前对话综合成一份 spec 加一组曳光弹 ticket，写入 `docs/workflow/specs/<slug>/`。

## 5. 实现

- `cwl-direct`（手打）—— 范围明确、不需要计划：读项目约定，写一份一次性清单，直接做成正式实现。
- `cwl-implement`（手打）—— 按 spec 或一组 ticket 实现；收尾带评审，不自动提交。
- `cwl-tdd`（模型）—— 红 → 绿循环的参照：好测试、接缝、反模式。
- `cwl-clean-code`（手打）—— 实现完成后整理：注释、重复、死代码、命名、函数形状。
- `cwl-ps-never-block`（模型）—— 可逆的活直接做，把结果摆出来让人事后纠正；确认只留给不可逆的动作。

## 6. 验证

- `cwl-code-review`（模型）—— 对固定点起的改动做两轴评审（标准 / Spec），只报不改。
- `cwl-debug-mode`（手打）—— 代码看着对、行为不对：提假设、插桩取证、定点修复、清场。
- `cwl-ps-statechart`（手打）—— 把穿过一串状态的系统画成状态图，给出到达违规节点的最短路径。
- `cwl-ps-create-verification-skill`（手打）—— 生成项目本地的验证手册（启动 / 体检 / 驱动 / 取证 / 清理）。
- `cwl-ps-maintain-verification-skill`（手打）—— 定期核对验证手册是否还对得上真实应用。
- `cwl-ps-create-formal-verification-skill`（手打）—— 找出承诺最重、测试最够不着的代码，用合适的工具验一条性质。
- `cwl-ps-maintain-formal-verification-skill`（手打）—— 代码变了之后把形式化验证拉回同步。

## 7. 交付

- `cwl-pr`（模型）—— 写 PR 正文：最小视图（Summary）、前后证据（Evidence）、合并风险（Merge Danger）。

## 8. 文档

- `cwl-docs-write`（手打）—— 写文档之前读：先定模式与骨架，再讲清系统、查结构、措辞与出处。
- `cwl-docs-audit`（手打）—— 只读审计：死链、失效说法、语义漂移，按主题出临时报告。
- `cwl-docs-revise`（手打）—— 按报告修订：事实直接改并给 diff，结构先提案，删除单独确认。
- `cwl-writing-for-agents`（模型）—— 给 agent 写文档：技能、`AGENTS.md`、被指针抵达的文档。
- `cwl-unslop`（模型）—— 去 AI 腔：31 条模式加中文特有的高频痕迹。

## 随时可用与平行轨道

- `cwl-show-me`（手打）—— 换个呈现：图、调用树、代码形状草图，或一份 HTML 视觉件。
- `cwl-wait-what`（手打）—— 用户没跟上时，用简短的话总结：做了什么、进展、结果。
- `cwl-what-are-you-even-doing`（手打）—— 用户质疑时停下来：目标、为什么被反复纠正、下一阶段怎么对齐。
- `cwl-handoff`（手打）—— 把会话压成交接文档，供另一个 agent 接手。
- `cwl-retro`（手打）—— 复盘一次会话，给环境改进建议。
- `cwl-correct`（手打）—— 把 agent 反复犯的错变成架构、类型、检查，不留在文档里。
- `cwl-teach`（手打）—— 多会话教学：当前目录当有状态的教学工作区，一节课一个 HTML。
- `cwl-sync`（手打）—— 把本机技能同步成技能库最新版。

## 文件布局

```text
workflow/
├── cwl-*/SKILL.md          # 一个技能一份，平铺；frontmatter 的 name 与目录名一致
│   ├── references/         # 该技能按需读的材料，有的技能才有
│   └── INDEX.md            # 本文件，只在查全量时读
└── cwl-playbooks/          # 被技能引用的阶段文档，不是技能，没有 frontmatter
    ├── README.md
    └── investigation.md
```

装到技能根目录时同样平铺：`<技能根>/cwl-<名字>/SKILL.md`。技能之间的相对路径（如 `../cwl-playbooks/`）在平铺后仍然成立，因为所有 `cwl-*` 目录是兄弟。
