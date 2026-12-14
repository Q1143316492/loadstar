## 11 Exhaust the Design Space

> 译自 `reference/poteto-plugins/pstack/skills/principle-exhaust-the-design-space/SKILL.md`（原文 23 行）。frontmatter 按原样保留并附中译。

**frontmatter**

- `name`: `principle-exhaust-the-design-space`
- `description`: `Apply when facing a novel UI interaction or architectural decision with no precedent in the codebase. Build 2-3 competing prototypes and compare side by side before committing.`（面对没有先例的新 UI 交互或架构决定时适用。先做出 2–3 个彼此竞争的原型，并排比较，再定下来。）
- `disable-model-invocation`: `true`

---

# Exhaust the Design Space

面对没有既有先例的新交互或架构决定，先在实现之前探索几个具体的备选方案。做错东西的代价高于多探索三份方案。

**规则：** 正确答案不明显时，做出 2–3 个彼此竞争的原型或草图。把它们并排比较。然后才定下来。

**什么时候适用：**
- 新的 UI 交互（代码库里没有先例）
- 有多种可行走法的架构选择
- 用户体验取决于感觉而非逻辑的产品设计决定

**什么时候不适用：**
- 模式已经确立的机械实现
- 目标状态清楚的 bug 修复或重构
- 约束只允许一种可行走法的改动
