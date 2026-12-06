---
name: cwl-router
description: "拿不准用哪个技能？说你的处境，它指路——也可能是「什么都不用」。"
disable-model-invocation: true
---

# 路由

你不记得每个技能，就说两件事：**手上是什么**、**要的产出是什么**。我给出技能名，也可能说「什么都不用」。

按功能分七组：**想法落地**、**设计与重构**、**理解与调试**、**文档**、**验证**、**协作与环境**、**底层**。之后是**阶段之间**换不换窗口，和**什么都不用**。

多数技能是用户调用（手打名字才启动），少数模型可触发。我只是路标——要引用某个技能的具体做法前，先读它的 `SKILL.md`。

## 想法落地

从想法到交付，有先后：

1. `cwl-grill-with-docs` —— 盘问澄清想法，顺手把术语写进词汇表、把决策落成 ADR
2. `cwl-to-plan` —— 综合成 spec 和一组曳光弹 ticket，不再访谈
3. `cwl-implement` —— 按 ticket 实现，收尾带评审，不自动提交
4. `cwl-code-review` —— 标准 / Spec 两轴评审，只报不改
5. `cwl-pr` —— 写 PR 正文：Summary / Evidence / Merge Danger
6. `cwl-retro` —— 在同一会话里复盘，提环境改进

前两步在同一个不中断的窗口里完成，之后各开新窗。

不在这个顺序里的：

- `cwl-wayfinder` —— 想法装不进一个会话：画成决策地图逐张解，出口并回 `cwl-to-plan`
- `cwl-wayfinder-map-view` —— 地图票多，画成一页看清谁挡着谁
- `cwl-direct` —— 范围明确、不需要计划：直接做成正式实现

## 设计与重构

- `cwl-codebase-design` —— 深模块词汇：模块、接口、深度、接缝
- `cwl-domain-modeling` —— 建立、打磨领域词汇表与 ADR
- `cwl-improve-codebase-architecture` —— 改善代码库：找加深机会，出报告
- `cwl-prototype` —— 一次性原型回答设计问题，逻辑或 UI
- `cwl-clean-code` —— 实现后整理代码：注释、重复、死代码、命名、函数形状

## 理解与调试

- `cwl-code-tour` —— 陌生代码库先读哪里：按模块排路线，标出浅模块
- `cwl-research` —— 查一手事实（官方文档、源码），留一份带引用的笔记
- `cwl-debug-mode` —— 代码看着对、行为不对：提假设、插桩取证、定点修复
- `cwl-statechart` —— 把 bug 穿过一串状态画成状态图，给出到达违规节点的最短路径

## 文档

- `cwl-docs-write` —— 模式骨架、讲清系统的四块、结构、措辞、出处；写文档前先读
- `cwl-docs-audit` —— 只读审计：查死链与失效说法，按主题出报告
- `cwl-docs-revise` —— 按报告修订、归档、按内容命名落位、维护 `INDEX.md`

这三个都手打调用，模型不会自己带上。

- `cwl-writing-for-agents` —— 给 agent 写文档：技能、`AGENTS.md`、被指针抵达的文档

## 验证

- `cwl-create-verification-skill` / `cwl-maintain-verification-skill` —— 生成与保养回归验证手册
- `cwl-create-formal-verification-skill` / `cwl-maintain-formal-verification-skill` —— 生成与保养 TLA+ 等模型检查

## 协作与环境

- `cwl-handoff` —— 要携带上下文时换会话、换人、中途分叉
- `cwl-show-me` —— 换个呈现：图、调用树、代码形状草图
- `cwl-wait-what` —— 重讲没懂的那一条：先结论，再补前提
- `cwl-what-are-you-even-doing` —— 用户质疑时停下来：目标、反复被纠正的原因、下一阶段怎么做
- `cwl-teach` —— 跨多次会话学一个主题，一节课一个 HTML
- `cwl-correct` —— 把 agent 反复犯的错变成架构、类型、检查，不留在文档里
- `cwl-sync` —— 把本机技能同步成技能库最新版
- `cwl-pet` —— 桌宠的日常操作：状态、重启、阈值、钩子

## 底层：被引用，不用记

`cwl-grilling`（盘问原语）、`cwl-tdd`（红绿循环参照）。

## 阶段之间：换不换窗口

按这个顺序想：

1. **继续** —— 默认，先排除它再谈换。
2. **开新窗口** —— 下一步不需要这段对话时。
3. **`cwl-handoff`** —— 要携带：换 harness、换目录、换人、中途分叉。
4. **子智能体** —— 足够独立、能无人值守跑完。
5. **压缩** —— 最后退路，细节会被抹平。

阶段中途只有两个选项：继续，或把剩余拆给子智能体。

## 什么都不用

一次性的小改动、一个直接的问题——直接说。技能是给有形状的工作的。
