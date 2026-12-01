## pstack playbook Refactoring

> 译自 `reference/poteto-plugins/pstack/skills/poteto-mode/playbooks/refactoring.md`（原文 15 行）。playbook 由 `poteto-mode` 按任务类型整段复制进流程，不是独立技能；这里按独立篇目译出，供评估。

---

### Refactoring（重构）

**契约归你所有。结构改变，行为不变。** 用于「refactor」「rename」「extract」「inline」「dedupe」「restructure」「move this module」「tidy up this area」这类请求。它与 Feature（新增行为）和 Bug fix（修正行为）不同。

如果清理过程中暴露出缺失的功能或真实的 bug，把它拆出去；先按钉住的契约交付结构改动。重新设计是允许的，但要给它命名并转给 Feature。大范围或横切的结构工作（跨越许多调用点的迁移、多个子系统的协同重塑）属于 **figure-it-out** 技能；这份 playbook 只管聚焦到中等规模的改动。

1. 先钉住行为契约。对受影响的子系统运行 **how** 技能，弄清契约；然后写一个刻画测试（characterization test）、快照或等价性测试架（equivalence harness），在任何结构移动之前捕获当前行为。有了这个测试架，「重构」才是一个可检验的断言（**principle-prove-it-works**）。如果这片区域没有覆盖，先写好钉子再碰结构。类型检查和 lint 不算钉子。
2. 命名目标形状。说清楚：如果今天从头建，模块布局、类型和调用图应该是什么样（**principle-foundational-thinking**、**principle-redesign-from-first-principles**）。如果目标跨出函数边界，在动手前运行 **architect** 技能，对形状做并行设计探索。
3. 先减后加。在引入新形状之前，删掉死重、收掉只有一个调用者的包装、去掉冗余校验、清除孤儿引用（**principle-subtract-before-you-add**）。能达到目标形状的最小改动才发货（**principle-laziness-protocol**）。「也许会有帮助」的投机性清理要回滚，不能留在改动里搭便车。
4. 以小步、保持行为不变的方式移动，每一步都让钉子保持绿色。对于 API 重塑，在同一波里迁移所有调用方并删除旧 API（**principle-migrate-callers-then-delete-legacy-apis**）。不要兼容垫片，不要新旧并行的路径。每次重命名都对着实际文件抽查；重命名会悄悄漏掉字符串、正文和反向引用里的用法。把机械性编辑委派给子智能体，用你配置的重构模型（默认 `composer-2.5-fast`），给出明确范围（文件路径、要移动的名字、要保持的行为）；diff 由你自己评审。
5. 在真实产物上证明行为未变，而不是「能编译」（**principle-prove-it-works**）。对较大的重塑，跑一次等价性检查：用脚本 diff 新旧输出、把录制的基线回放到新代码上，或通过相应的 control 技能在匹配的界面上跑一次冒烟。验证由你自己负责；不要相信委派者一句「看起来没问题」的总结。
6. 确认这次改动配得上它占的位置。成功的度量是读者负担下降（**principle-minimize-reader-load**）：问题与答案之间层数更少、隐藏状态更少、没有第二个使用者的间接层更少。如果这个 diff 没有在任何地方降低读者负担，就回滚它。
7. 整理成一组有序的小提交，把故事讲清楚。一个做减法的提交，然后是重塑，然后是后续清理，这样一次回滚只撤销一个切片。用 **sequence-verifiable-units** 原则技能来安排它们，使每个保持行为的切片在进入下一个之前保持绿色。运行 **Opening a PR**。

**回复：** 改动了什么结构、拿什么钉子对照、等价性证明、读者负担的差值、交付了什么、回滚了什么。没有新增行为。
