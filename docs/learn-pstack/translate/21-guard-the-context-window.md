## 21 Guard the Context Window

> 译自 `reference/poteto-plugins/pstack/skills/principle-guard-the-context-window/SKILL.md`（原文 17 行）。frontmatter 按原样保留并附中译。

**frontmatter**

- `name`: `principle-guard-the-context-window`
- `description`: `Apply when context is filling up: large outputs, long files, repeated reads, fan-out planning. Route bulk to subagents; keep summaries in the main thread, not raw payloads.`（上下文快满了时适用：大输出、长文件、重复读取、扇出式规划。大批量交给子智能体；主线程只留摘要，不留原始载荷。）
- `disable-model-invocation`: `true`

---

# Guard the Context Window

上下文窗口是有限的，会话之内不可再生。进入窗口的每个 token 都应该挣得它的位置。

**为什么：** 上下文溢出会拉低推理质量、产生压缩伪影、让进展停摆。与算力或时间不同，一次会话里花掉的上下文收不回来。

**模式：**

- **隔离大载荷（Isolate large payloads）。** 冗长的输出、截图、大文档交给子智能体。主上下文拿到的是摘要，不是原始数据。
- **不读用不到的东西（Don't read what you won't use）。** 按相关性有选择地读。文件对当前任务不需要，就跳过。
- **常用的内容留在原地（Keep frequently used content inline）。** 每次调用都要用的模板与参考，放在技能文件里，而不是每次花一次读取的单独文件里。
- **给阶段定尺寸、给范围设上限（Size phases and cap scope）。** 限制每阶段的文件数，设轮次预算，把机制成本算进去。
