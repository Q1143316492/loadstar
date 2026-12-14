## 13 Boundary Discipline

> 译自 `reference/poteto-plugins/pstack/skills/principle-boundary-discipline/SKILL.md`（原文 32 行）。frontmatter 按原样保留并附中译。

**frontmatter**

- `name`: `principle-boundary-discipline`
- `description`: `Apply when wiring validation, error handling, or framework adapters. Concentrate guards at system boundaries (CLI, config, network, external APIs); trust internal types and keep business logic in pure functions.`（接校验、错误处理或框架适配器时适用。把守卫集中在系统边界（命令行、配置、网络、外部 API）；信任内部类型，业务逻辑保持在纯函数里。）
- `disable-model-invocation`: `true`

---

# Boundary Discipline

把校验、类型收窄与错误处理放在系统边界。内部代码无条件信任。业务逻辑住在纯函数里，外壳薄而机械。

**为什么：** 散落各处的校验噪音大、重复、还给出虚假的安全感。数据在边界处校验一次。把逻辑挡在框架接线之外，这样不靠框架也能测。

**模式：**

- **边界处**（命令行参数、配置文件、外部 API、网络协议）：校验、返回错误、防御性处理。
- **系统内部：** 有类型的数据、错误向上传播、不重复校验。信任类型。

**应用：**

校验与错误处理：

- 在解析时校验配置（边界），不在业务逻辑里
- 边界处存原始数据，在使用点惰性解析
- 边界已经校验过，深层调用链里不再做多余的判空

代码组织：

- 业务逻辑放在无框架依赖的纯函数里
- 解析函数：从原始字节到类型化状态的纯变换
- 提示词构造：结构化状态进，字符串出
- 评分与评估：从状态到结果的纯变换

**检验：**

- 「这份数据此刻在穿越系统边界吗？」不在，校验就是多余的。
- 「这能不能做成纯函数、让外壳只负责调用？」能，就提出来。
