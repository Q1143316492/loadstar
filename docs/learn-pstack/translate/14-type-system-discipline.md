## 14 Type System Discipline

> 译自 `reference/poteto-plugins/pstack/skills/principle-type-system-discipline/SKILL.md`（原文 29 行）。frontmatter 按原样保留并附中译。

**frontmatter**

- `name`: `principle-type-system-discipline`
- `description`: `Apply when designing types, reviewing a function signature, or writing code in any statically-typed language. Make illegal states unrepresentable, brand semantic primitives, parse external data at boundaries, refuse to lie to the compiler, exhaust variants, derive from authoritative schemas.`（设计类型、评审函数签名，或在任何静态类型语言里写代码时适用。让非法状态不可表示，给语义原语打品牌，外部数据在边界解析，拒绝骗编译器，穷尽变体，从权威 schema 派生。）
- `disable-model-invocation`: `true`

---

# Type System Discipline

类型检查器是一个证明助手。用它把不可能的状态、混用的原始类型、没处理的变体挡在编译期。任何你放过去当运行时数据的东西，都会变成编译器本可拦住的运行时失败。

适用于任何有类型的语言。`typescript-best-practices` 这类技能把它落到具体语法。

**模式：**

- **让非法状态不可表示（Make illegal states unrepresentable）。** 把变体建模成和类型（sum type）：TypeScript 的可辨识联合、Rust/Swift/Kotlin 带载荷的枚举、Scala 的密封类、Haskell/OCaml 的 ADT。不要把状态建模成一袋可选字段，让互相矛盾的组合也能编译。有一个值得点名的隐蔽反模式：`{ completed: boolean; completedAt?: Date }` 允许 `completed: true; completedAt: undefined`，这毫无意义。让布尔值从单一来源派生（如 `completedAt !== null`），或把变体显式建模成 `{ kind: 'open' } | { kind: 'done'; at: Date }`。如果一个 bug 逼你问「等等，这个组合真能发生吗？」，说明类型太松了。
- **给语义原始类型打品牌（Brand semantic primitives）。** `UserId` 与 `OrderId` 底下都是字符串，但不该可以互换。Rust 的 newtype、Swift 的 opaque type、Kotlin 的 value class、Haskell 的 phantom type、TypeScript 的 branded intersection。创建时校验一次，下游信任类型。
- **外部数据在解析之前是无类型的（External data is untyped until parsed）。** RPC 载荷、JSON、IPC 消息、命令行参数、配置文件、环境变量、数据库行。每个边界都放一个解析函数，把非结构化输入变成类型化模型。校验放哪里，见 **boundary-discipline** 原则技能。
- **不对类型系统撒谎（Don't lie to the type system）。** 类型断言、不安全强转、绕过编译器的断言函数，都是待爆的运行时崩溃。编译器证不出某个事实，就去证明它（校验、收窄、细化模型），或者承认这个强转是隐患。今天埋下的强转，就是下周写的复盘。
- **穷尽匹配是编译器的工作（Exhaustive matching is the compiler's job）。** 对和类型做匹配时，新增一个变体却没处理，编译必须失败。用语言自己的写法：TypeScript 里 `never` 类型的绑定、Rust 里不加注解的 `match`、Haskell 的 `-Wincomplete-patterns`、Kotlin 密封类匹配的穷尽性检查。
- **从权威 schema 派生类型（Derive types from authoritative schemas）。** protocol buffer、OpenAPI spec、GraphQL schema、数据库迁移或 design token 文件定义了形状时，从它派生，不手写一份平行类型。手工复制会漂移。见 **encode-lessons-in-structure** 原则技能。
- **偏好编译期，而非运行期（Prefer compile-time over runtime）。** 每一条运行时断言、判空和 `instanceof`，都是在承认类型系统没扛住它该扛的重量。把检查推到类型上。

**检验：**

- 「我能不能写一句注释，说明这组字段什么时候有效？」能，说明类型太松，拆成和类型。
- 「我的两个函数参数共用同一个原始类型，意思却不同吗？」打品牌。
- 「这个 `any`、这个 `as`、这个 `assertNotNull` 是哪来的？」追到边界，在那里校验。
- 「下个月加一个新变体，编译器会告诉下一个 agent 去哪加分支吗？」不会，说明匹配不穷尽。
- 「这个类型是不是在复制另一个文件拥有的形状？」是，就派生。
