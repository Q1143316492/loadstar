---
name: cwl-ps-unslop
description: "对任何给人读的文字（回复、文档、技能）做一遍去 AI 腔检查：删套话、空泛归因与宣传腔，换成具体的动作、事实或数字；文字需要查「像不像 AI 写的」时使用。"
---

# Unslop（去 AI 腔）

编辑文字，去掉 AI 模式，加回人的声音。

## 过程

1. 扫一遍下面的模式。
2. 重写。保住意思，贴合原定语气。
3. 加灵魂（见下一节）。
4. 自审：「这段为什么一眼看出是 AI 写的？」修掉剩下的痕迹。

## 加灵魂

去掉模式只是一半。无菌、没有声音的文字一样明显。

- **有观点。** 对事实做出反应，而不是中立地罗列利弊。
- **变化节奏。** 短句。然后是不慌不忙的长句。混着来。
- **承认复杂。** 「impressive but also kind of unsettling（厉害，但也有点让人不安）」胜过「impressive（厉害）」。
- **合适时用「我」。** 第一人称不丢专业。
- **留一点毛边。** 完美的结构显得像算法生成的。
- **具体。** 不写「this is concerning（这令人担忧）」，写「there's something unsettling about agents churning away at 3am（凌晨三点还有 agent 在不停转，总让人有点不安）」。

## 要识别并修掉的模式

模式名保留英文原词，后面括号里是中文语境下的对应说法。

### 内容

1. **Significance inflation（意义膨胀）。** "pivotal moment（关键时刻）"、"testament to（见证了）"、"evolving landscape（不断演进的格局）"、"setting the stage for（为……奠定基础）"、"indelible mark（不可磨灭的印记）"、"deeply rooted（深深植根于）"。删掉吹捧，说发生了什么。
2. **Notability name-dropping（借名气堆媒体）。** 不带上下文地罗列媒体名。挑一家，说它说了什么。
3. **Superficial -ing phrases（表面 -ing 短语）。** "highlighting...（凸显了）"、"ensuring...（确保了）"、"reflecting...（反映了）"、"showcasing...（展示了）"、"fostering...（培育了）"。删掉，或用真实来源展开。
4. **Promotional language（宣传腔）。** "nestled（坐落于）"、"vibrant（生机勃勃）"、"breathtaking（令人惊叹）"、"groundbreaking（开创性的）"、"renowned（享有盛誉）"、"stunning（惊艳）"、"must-visit（必去）"。用中性的描述。
5. **Vague attributions（含糊归因）。** "Experts believe（专家认为）"、"Industry reports suggest（行业报告显示）"、"Some critics argue（一些批评者指出）"。点名来源，或者删掉。
6. **Formulaic challenges（公式化转折）。** "Despite challenges... continues to thrive.（尽管面临挑战……依然蒸蒸日上。）"换成具体事实。

### 语言

7. **AI vocabulary（AI 词汇）。** Additionally、crucial、delve、enduring、enhance、fostering、garner、interplay、intricate、landscape（抽象义）、pivotal、showcase、tapestry（抽象义）、testament、underscore、vibrant。中文的同类词：「赋能」「闭环」「抓手」「颗粒度」「对齐」「底层逻辑」。换成朴素的词，或写出具体动作。
8. **Copula avoidance（回避系动词）。** 该说「是」「有」的地方，写成「充当」「作为」「拥有」「具备」。中文里还有「扮演着……的角色」「起到了……的作用」。直接说「是」或「有」。
9. **Negative parallelisms（否定式对仗）。** "It's not just X, it's Y.（不只是 X，而是 Y。）"直接说重点。
10. **Rule of three（三件套）。** 硬把想法凑成三组。该几个就几个。
11. **Synonym cycling（同义词轮换）。** 一段里主角、主人公、中心人物、英雄轮流出现。挑一个，重复用。
12. **False ranges（虚假范围）。** "from X to Y（从 X 到 Y）"，而 X 和 Y 不在一个有意义的刻度上。直接列出主题。

### 风格

13. **Em dash overuse（破折号滥用）。** 英文里完全避开 em dash，只用句号或逗号。中文的「——」是正常标点，保留它在语气停顿处的用法；一句话里出现两次以上，就该拆成两句。
14. **Colon overuse（冒号滥用）。** 列表或例子之前用冒号可以。句中的连接改用冒号是 AI 腔，把话拆开，让重点自己站住。
15. **Boldface overuse（加粗滥用）。** 加粗留给承重的事实；专有名词和缩写保留原样。
16. **Inline-header lists（行内标题式列表）。** 痕迹是用加粗标签加冒号复述这一行："**Performance:** Performance improved...（**性能：** 性能提升了……）"。改成散文。以句号结尾、点出条目、后面跟着真正的新细节的加粗引导句（"**Schema in TypeScript.** Tables live in one file."）可以，不是痕迹。
17. **Title case headings（标题每词大写）。** 英文标题用句首大写。中文没有大小写，对应的是标题里堆营销词：「全面解析」「深度揭秘」「一文读懂」。
18. **Decorative emojis（装饰性 emoji）。** 从标题和列表里删掉。
19. **Curly quotes（弯引号）。** 英文换成直引号；中文用直角引号「」，不用弯引号“”。

### 交流痕迹

20. **Chatbot phrases（聊天机器人套话）。** "I hope this helps!（希望这对你有帮助！）"、"Let me know if...（有问题随时说）"、"Of course!（当然！）"、"Certainly!（没问题！）"删掉。
21. **Cutoff disclaimers（截止免责声明）。** "While specific details are limited...（由于具体细节有限……）"找来源，或者删掉。
22. **Sycophantic tone（谄媚腔）。** "Great question! You're absolutely right!（好问题！你说得完全对！）"直接回应。

### 填充

23. **Filler phrases（填充短语）。** "In order to" 改成 "To"；中文里「为了能够」改成「为了」，「由于……这一事实」改成「因为」，「值得注意的是」直接删。
24. **Excessive hedging（过度含糊）。** "could potentially possibly be argued that it might" 改成 "may"；中文里「或许可以说可能」改成「可能」。
25. **Generic conclusions（笼统收尾）。** "The future looks bright.（未来可期。）"说具体的计划或事实。

### 行话

26. **Abstract metaphor nouns（抽象隐喻名词）。** substrate、wedge、vector、locus、vantage、nexus、primitive（作名词）、harness（作隐喻）、surface（如「API surface」）、bedrock、scaffolding（作隐喻）、modality、paradigm、gold-plating。中文的对应：「底座」「生态」「打通」「形成合力」「组合拳」「护城河」。这些读起来很技术，但通常有一个更朴素的具体词。挑那个具体的词。

### 平实表达

27. **说具体的东西。** 不要把简单的点包进抽象框架，也不要描述某物感觉如何而不是它做了什么。「the database stays close at hand（数据库就在手边）」「SQL you can read（你能读懂的 SQL）」都在命名一种感觉。修法是点名机制或数字：「`.toSQL()` returns the exact string sent to the database（返回的就是发给数据库的那条字符串）」「a column rename fails the build（改一个列名，构建就会失败）」。问这句在告诉读者做什么或知道什么，然后写那个。如果没法把它重述成一条具体指令、事实或数字，就删掉。
28. **拆开或缩短密集句。** 读者要回头重读才能解析一句时，把它拆成两句，或砍掉从句。一句一个想法。
29. **主动语态。** 抓 "is/are/was/were + 过去分词"，点出施动者："queries are validated（查询被校验）"改成 "the compiler validates queries（编译器校验查询）"。中文同理，少用「经过……处理」「被……」，让施动者做主语。只有施动者未知、或确实不重要时，被动才可以。
30. **砍掉副词，或换更强的动词。** "runs quickly（跑得很快）"改成 "is fast（很快）"，或给出数字。"significantly improves（显著提升）"改成量出来的差值。一个副词在撑着一个弱动词，说明动词不对。
31. **优先用朴素的词。** "utilize" 改成 "use"；中文里「利用」改成「用」，「促进」改成「帮」，「大量」改成「很多」，「在……的情况下」改成「如果」。更花哨的同义词很少更清楚。

## 中文里另有的高频痕迹

英文清单训练出来的模式之外，中文写作另有一套容易看出来的痕迹：

- **「首先 / 其次 / 最后」**：没有真实顺序时硬排。该几段就几段。
- **动词名词化**：「对……进行了优化」改成「优化了……」；「进行了一个……的操作」改成动词本身。
- **「这不仅……更是……」**：意义膨胀的中文版，说清它到底是什么。
- **三行排比、每行字数相近**：最明显的中文 AI 节奏痕迹。换成一句长一句短。
- **「让我们」「我们可以看到」**：教程腔。直接写事实。
- **每段以「在……的背景下」「随着……的发展」开头**：铺垫。从主体开始写。
- **「综上」「总而言之」**：通用式收尾，换成具体的结论或下一步。
