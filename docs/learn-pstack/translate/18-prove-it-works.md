## 18 Prove It Works

> 译自 `reference/poteto-plugins/pstack/skills/principle-prove-it-works/SKILL.md`（原文 33 行）。frontmatter 按原样保留并附中译。

**frontmatter**

- `name`: `principle-prove-it-works`
- `description`: `Apply after completing a task, before declaring done. Verify against the real artifact (run the feature, read the actual value, inspect the diff), not a proxy, self-report, or 'it compiles.'`（完成任务之后、宣布完成之前适用。对着真实产物验证（跑功能、读实际值、看 diff），不靠代理指标、自我报告或「它能编译」。）
- `disable-model-invocation`: `true`

---

# Prove It Works

每一项任务的产出都直接对着真实的东西验证。不从代理指标、自我报告或「它能编译」推断。

**为什么：** 未验证的工作，正确性未知。间接验证（文件修改时间、输出新鲜度、agent 自我报告、缓存的截图）感觉比直接观察便宜。但基于错误推断去行动，代价远高于看一眼源头。

**模式：** 完成任何任务后问：「我怎么证明它真的能工作？」

查真实的东西，不查代理：

- 直接查进程是否活着，不通过派生状态间接查
- 读实际的值，不读缓存或派生的表示
- 验证失败时，先怀疑观察方法，再怀疑系统

代码与功能：

1. 构建它（必要但不充分）
2. 运行它，走真实的特性路径
3. 检查整条链：数据从输入流到输出了吗？
4. 涉及集成时，端到端测完整通信路径

委派：信任产物，不信任自我报告。

验证委派出去的工作时，检查实际的产物（`git diff`、文件内容、运行时行为），不读被委派者的总结。agent 报告的是它打算做的，不总是实际发生的。

## 能脚本化就脚本化检查

最强的证明是一份可重复跑同一比对的确定性脚本，不是一次性的肉眼一瞥。写脚本、跑它，把输出留成评审者能重跑的产物，而不是相信你的话。一份比对旧、新编译产物的脚本，能抓住一眼扫过会漏掉的东西。

把产物留在人能看见的地方。只有大型或复杂的工作（比如一次大移植或迁移），才为日后需要可审计的痕迹而提交它（**show-me-your-work** 技能）。大多数工作只需要它可见，不需要提交。
