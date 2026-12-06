---
name: cwl-show-me
description: "把当前话题画给用户看：伪代码、调用树、结构草图，或一份专注的 HTML 视觉件。"
disable-model-invocation: true
---

把当前话题画给用户看。不写开场白，正文从简。

这份文件先讲画图时怎么给读者解释名词，再给一份视图品种的清单：按话题挑一种，挑最省的那种。最后一种是 HTML 视觉件，它还要落盘并打开。

## 画之前先给名字

图里第一个出现的名词，读者通常不认识：`RetryPolicy`、`arena`、`40 元`。每个新名词第一次出现时，紧跟一句括号说明，读者不必停下来猜：

```text
submitForm
  createSession          (新建一次会话，带上传的 prompt)
    persistPrompt         (把 prompt 写进会话目录)
    launchAgent           (起后台智能体，返回任务 id)
```

- **括号里写它是什么、做什么**，不写它怎么实现。「40 元（一个月的订阅费）」而不是「40 元（由 billing 模块按套餐计算）」。
- **同一个名字只解释一次**，后面重复出现不再加括号。
- **解释写在它第一次出现的位置**，不集中放到末尾的术语表；读者按图的顺序读，需要时的解释就在手边。
- 名字本身取自代码，别改成近义词——读者要拿它去文件里检索。

## 形状

- 逻辑或算法，写成伪代码：

```text
on(save)
  if content is unchanged
    return cached result
  write new content
  return fresh result
```

- 运行时的控制流，画成调用树：

```text
submitForm
  createSession
    persistPrompt
    launchAgent
  navigateToSession
```

- UI 结构，画成组件树，只留真正要紧的状态与模块边界：

```tsx
<SessionPage> (apps/example/src/routes/session.tsx)
  useSessionEvents()
  <SessionToolbar>
    <RunSkillButton> (packages/ui)
```

- 文件职责或一次大范围重构，画成浅树：

```text
src/
├── commands/       # parses user actions
├── sessions/       # owns session state
└── transport/      # sends API requests
```

- 组件之间怎么交互、控制流、数据流，用 Mermaid：

```mermaid
sequenceDiagram
    participant User
    participant UI
    participant Daemon
    User->>UI: choose command
    UI->>Daemon: send expanded prompt
    Daemon-->>UI: stream result
```

## 变了什么

要讲的是「变了什么」、而周围的形状本来就存在时，用 `diff`。缩进照搬上面那几种树，行首标 `+` / `-`，未改的行留原样。diff 的形状跟着改动的类型走——下面四种各自不同的地方在于「哪一行值得单独标出来」。

组件改动，标出新增的组件与它落进的父级：

```diff
 <SessionPage>
   useSessionEvents()
   <SessionToolbar>
+    <RunSkillButton />
   <SessionTimeline>
+    <SkillResultCard />
```

文件布局改动，一次说清新增、删除、改名与拆成目录：

```diff
 src/
 ├── commands/
+│   └── show-me.ts       # expands the slash command
 ├── sessions/
-└── transport.ts
+└── transport/
+    ├── client.ts
+    └── stream.ts
```

调用树或调用栈改动，标出新增的调用、以及被替换掉的整条路径：

```diff
 submitForm
   createSession
     persistPrompt
+    expandSkillMention
     launchAgent
-  navigateToSession
+  navigateToSession
+    subscribeToEvents
```

状态或控制流改动，旧行 `-`、新行 `+`，一个分支替换另一个分支：

```diff
 on(save)
-  write content
+  if content is unchanged
+    return cached result
+  write new content
+  invalidate cache
```

整块都新、或者省掉的上下文会藏住归属和顺序、或者用户需要一段能直接抄走的形状，就整块写出来：

```ts
function expandSkill(command: string): string {
  const skillName = command.slice(1)
  return `use the ${skillName} skill`
}
```

## HTML 视觉件

默认不用，除非用户要求

UI、布局、状态对比，或密到 Mermaid 画不清的概念，写一个专注的 HTML 文件：图、信息图、或几页幻灯片，哪个贴题用哪个。用真实的标签和数据，桌面上和窄屏上都读得通。

从本技能目录下的 `TEMPLATE.html` 起步：拷一份，样式块留着，正文换掉。数字条、卡片、目录树、前后对比、提示框都在里面。内容需要新形状时才往上加布局。

写到系统临时目录（`$TMPDIR`，没有就用 `/tmp`；Windows 上是 `%TEMP%`），文件名 `show-me-<描述>.html`，仓库里不落文件。然后打开给用户看，并给出绝对路径：

```
Bash(open path/to/show-me-{description}.html)
```

### 分寸

每个视觉件挨着它支撑的那几句话放。只留回答当前问题所需的那几个调用、文件、props、状态和边界。

下面这些手段用一种还是几种都行，全用上倒不太可能。自己判断，别一次性压垮用户。
