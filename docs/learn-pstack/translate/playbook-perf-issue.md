## pstack playbook Perf issue

> 译自 `reference/poteto-plugins/pstack/skills/poteto-mode/playbooks/perf-issue.md`（原文 13 行）。playbook 由 `poteto-mode` 按任务类型整段复制进流程，不是独立技能；这里按独立篇目译出，供评估。

---

### Perf issue（性能问题）

**度量叙事归你所有。计划、评审、核对数字。** 每一项修复都绑定一次度量；不要用读源码代替测量。

1. 通过匹配的 control 技能采集基线 trace。
2. 用 `how` 为假设打地基；没有实际跑过，就不要声称性能天花板。
3. 从 trace 出发计划修复。如果跨出函数边界，先 `architect`。把实现委派给子智能体，用你配置的 perf-issue 模型（默认 `gpt-5.5-high-fast`）；diff 由你自己评审。采集修复后的 trace。应用 **sequence-verifiable-units** 原则技能，每次尝试都先验证再试下一个。
4. 解析并比对产物（JSON 转 sqlite，再 diff）。「无法判定」或「跑错界面」不算通过；要标出来。
5. 在 PR 里引用这次度量。
6. 运行 **Opening a PR**。

**回复：** 基线数字、修复后数字、差值、产物路径。
