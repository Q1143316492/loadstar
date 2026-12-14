## 24 Architect

> 译自 `reference/poteto-plugins/pstack/skills/architect/SKILL.md`（原文 79 行）。frontmatter 按原样保留并附中译。

**frontmatter**

- `name`: `architect`
- `description`: `Sketch types, signatures, and module structure before code, then stay in the loop while implementation fills in. Use for /architect, 'architect this', 'design this', or non-trivial work where jumping to code would lock in the wrong shape.`（在写代码之前先勾出类型、签名与模块结构，实现往里填的时候保持参与。用于 `/architect`、「architect this」「design this」，以及直接跳进代码会把形状锁错的非平凡工作。）

---

# Architect

先设计，再实现。用 `not implemented` 的函数体与伪代码，勾出类型、函数签名、类的形状与模块边界。综合多个模型视角，再按选定的草图写代码。如果实现证明草图错了，丢掉它，重新设计。

## 开始

开工前先开一份 todolist，每个阶段一条。没有检查点的自主模式，靠这份清单显示当前处在哪一阶段，并防止阶段悄悄消失。

1. Ground（扎进现实）
2. Sketch（勾草图）
3. Agree（确认）
4. Implement（实现）
5. Scrap（推倒重来）

## 阶段 A：把问题扎进现实

给新代码会碰到的每一个系统，建立真实的心智模型。对相关子系统跑 **how** 技能。既有结构本身就是约束、或设计必须反向推动它时，用 Critique 模式。

说出一个文件名不叫扎进现实。要产出 `how` 规定的、追过一遍的模型。如果设计重新定义了归属或分层，再对既有形状跑 **why** 技能，让背后的理由成为约束，而不是猜测。

只有工作确实是全新的、周围没有任何要集成的系统时，才跳过阶段 A。

## 阶段 B：勾草图

把设计草图任务和阶段 A 的扎实现实产物交给 **arena** 技能。把 `references/runner-prompt.md` 作为每个 runner 的提示词传进去。每个候选按 `references/rationale-template.md` 的形状交出一份设计包：先写调用方的用法，再由它推出类型草图、函数签名、模块地图与散文式理由。

用你配置的 architect runners（默认 `claude-opus-4-8-thinking-xhigh`、`gpt-5.5-high-fast`、`composer-2.5-fast`）。

这是 **exhaust-the-design-space** 原则技能的具体化：整形的备选方案，而不是在同一个形状里做点状修补。

Arena 返回一份综合后的设计包。综合的选择填进理由文档的「Synthesis decision」一节。

## 阶段 C：确认（可选）

默认：拿着综合后的设计直接进入实现，不设人工检查点。

调用方明确要求时才开检查点：「/architect with checkpoint」「实现之前停下来给我看」之类。这时把综合后的设计摆出来，停下来等签核。

两种情况下，综合结果都可以单独作为一个 commit 交付。这就是 **foundational-thinking** 原则技能的「先搭脚手架」模式：后续 commit 读起来就是在一个稳定契约上填函数体。填的过程中有计划、有范围的破坏是可以的，见 **outcome-oriented-execution** 原则技能。实现前想对设计施加对抗压力，就对综合后的草图跑 **interrogate** 技能。

如果人对形状提出异议（检查点时或事后），把它当作阶段 A 的证据。重新扎进现实、重跑阶段 B，再继续写代码。

## 阶段 D：按草图实现

把 `not implemented` 的函数体换成代码，把伪代码换成逻辑。综合后的草图就是契约。

偏离草图是值得摆出来的信号，不是要默默吸收的摩擦。某个函数需要一个草图没预见的参数，就问清楚：是草图错了、需求漏了，还是实现越界了。摆出来，不要硬拧上去。

## 阶段 E：架构错了就推倒

如果实现不断产生草图吸收不了的摩擦，就把草图扔掉。不要往错的设计上硬拧补丁，见 **redesign-from-first-principles** 与 **fix-root-causes** 原则技能。

信号是**模式**，不是单个实例。迹象：

- 同一种形状的绕行反复出现在互不相关的代码里。
- 多个互不相关的边界情况，全都要特判分支。
- 类型要靠逃生舱（`any`、类型转换、现场总是被赋值的可选字段）才能编译。
- 草图说状态不共享，却反射性地觉得「这里需要一把锁」。
- 调用方必须知道抽象的内部规则才能用它。
- 整个实现里出现两处或更多同形状的、彼此独立的阶段 D 偏离。摆出偏离是阶段 D 的职责；同一形状反复出现，才是阶段 E 的扳机。

用判断力。几个边界情况定不了一个架构的罪。有些问题确实复杂；数据的复杂度不是设计的复杂度。重写的信号是同形状的反复摩擦，不是单个难例。

推倒时：

1. 对已经建出来的东西重跑 **how** 技能。实现学到的教训作为输入进入新设计，而不是凭感觉。
2. 按 redesign-from-first-principles，把新约束当作第一天的假设重新设计。
3. 按 **subtract-before-you-add** 原则技能，先减后加。新草图在长大之前，应当比旧草图小。
4. 回到阶段 B，重跑 arena。

## 产出

调用方的用法写在最前，类型草图由它推出。小改动是一个文件，装新类型与签名；大一点的工作给模块地图加类型定义。理由文档随产物一起交，形状照 `references/rationale-template.md`，含用法草图与综合决策。
