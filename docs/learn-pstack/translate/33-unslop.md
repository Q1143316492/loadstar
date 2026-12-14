## 33 Unslop

> 译自 `reference/poteto-plugins/pstack/skills/unslop/SKILL.md`（原文 80 行）。frontmatter 按原样保留并附中译。

**frontmatter**

- `name`: `unslop`
- `description`: `Cut AI tells from any writing. Must always apply.`（从任何文字里削掉 AI 腔。必须始终应用。）

---

# Unslop

编辑文字，去掉 AI 模式，加回人的声音。

## 过程

1. 扫一遍下面的模式。
2. 重写。保住意思，贴合原定的语气。
3. 加灵魂（见下一节）。
4. 自审：「是什么让这段看起来明显是 AI 写的？」把剩下的痕迹修掉。

## 加灵魂

去掉模式只是一半。无菌、没有声音的文字一样明显。

- **有观点。** 对事实做出反应，而不是中立地罗列利弊。
- **变化节奏。** 短句。然后是不慌不忙的长句。混着来。
- **承认复杂。** 「厉害，但也有点让人不安」胜过「厉害」。
- **合适时用「我」。** 第一人称不丢专业。
- **留一点毛边。** 完美的结构显得像算法生成的。
- **具体。** 不写「这令人担忧」，写「凌晨三点还有 agent 在不停转，总让人有点不安」。

## 要识别并修掉的模式

### 内容

1. **Significance inflation（意义膨胀）。** "pivotal moment"、"testament to"、"evolving landscape"、"setting the stage for"、"indelible mark"、"deeply rooted"。删掉吹捧，说发生了什么。
2. **Notability name-dropping（借名气堆媒体）。** 不带上下文地罗列媒体名。挑一家，说它说了什么。
3. **Superficial -ing phrases（表面 -ing 短语）。** "highlighting..."、"ensuring..."、"reflecting..."、"showcasing..."、"fostering..."。删掉，或用真实来源展开。
4. **Promotional language（宣传腔）。** "nestled"、"vibrant"、"breathtaking"、"groundbreaking"、"renowned"、"stunning"、"must-visit"。用中性的描述。
5. **Vague attributions（含糊归因）。** "Experts believe"、"Industry reports suggest"、"Some critics argue"。点名来源，或者删掉。
6. **Formulaic challenges（公式化转折）。** "Despite challenges... continues to thrive." 换成具体事实。

### 语言

7. **AI vocabulary（AI 词汇）。** Additionally、crucial、delve、enduring、enhance、fostering、garner、interplay、intricate、landscape（抽象义）、pivotal、showcase、tapestry（抽象义）、testament、underscore、vibrant。换成朴素的词。
8. **Copula avoidance（回避系动词）。** "serves as"、"stands as"、"boasts"、"features"。直接说 "is" 或 "has"。
9. **Negative parallelisms（否定式平行）。** "It's not just X, it's Y." 直接说重点。
10. **Rule of three（三件套）。** 硬把想法凑成三组。该几个就几个。
11. **Synonym cycling（同义词轮换）。** 一段里主角、主人公、中心人物、英雄轮流出现。挑一个，重复用。
12. **False ranges（假范围）。** "from X to Y"，而 X 和 Y 不在一个有意义的刻度上。直接列出主题。

### 风格

13. **Em dash overuse（滥用长破折号）。** 完全避开长破折号。只用句号或逗号（不用括号，不用短破折号，也不拿连字符冒充破折号）。长破折号是 AI 痕迹，改用括号只是拿一种痕迹换另一种。一个想法需要分隔时，结束句子，或用逗号。
14. **Colon overuse（滥用冒号）。** 列表或例子之前用冒号可以。不要拿它当句中的连接词。"If you're coming from traditional automation: instead of registering event handlers, you describe conditions" 里的冒号什么也没加。重写，让重点自己站住，不靠对比框架。"Describing when the scheduler should fire works best as plain English." 同样的意思，没有拐杖标点。
15. **Boldface overuse（滥用加粗）。** 不要给每个专有名词或缩写都加粗。
16. **Inline-header lists（行内标题式列表）。** 痕迹是用加粗标签加冒号复述这一行："**Performance:** Performance improved..."。改成散文。以句号结尾、点出条目、后面跟着真正的新细节的加粗引导句（"**Schema in TypeScript.** Tables live in one file."）可以，不是痕迹。
17. **Title case headings（标题每词大写）。** 用句首大写。
18. **Decorative emojis（装饰性 emoji）。** 从标题和 bullet 里删掉。
19. **Curly quotes（弯引号）。** 换成直引号。

### 交流痕迹

20. **Chatbot phrases（聊天机器人套话）。** "I hope this helps!"、"Let me know if..."、"Of course!"、"Certainly!"、"Found the smoking gun!" 删掉。
21. **Cutoff disclaimers（截止免责声明）。** "While specific details are limited..." 找来源，或者删掉。
22. **Sycophantic tone（谄媚腔）。** "Great question! You're absolutely right!" 直接回应。

### 填充

23. **Filler phrases（填充短语）。** "In order to" 改成 "To"。"Due to the fact that" 改成 "Because"。"It is important to note that" 直接删掉。
24. **Excessive hedging（过度含糊）。** "could potentially possibly be argued that it might" 改成 "may"。
25. **Generic conclusions（笼统收尾）。** "The future looks bright." 说具体的计划或事实。

### 行话

26. **Abstract metaphor nouns（抽象隐喻名词）。** Substrate、wedge、vector、locus、vantage、nexus、primitive（作名词）、harness（作隐喻）、surface（如「API surface」）、bedrock、scaffolding（作隐喻）、modality、paradigm、gold-plating。这些读起来很技术，但通常有一个更朴素的具体词。"Substrate" 改成 "base"。"Wedge in" 改成 "add"。"Vector" 改成 "way" 或 "method"。"Gold-plating" 改成 "more than the job needs"。挑那个具体的词。

### 平实表达

27. **说具体的东西。** 不要把简单的点包进抽象框架，也不要描述某物感觉如何而不是它做了什么。"the database stays close at hand"、"SQL you can read"、"types that follow your schema" 都只是在命名一种感觉。修法是点名机制或数字："`.toSQL()` returns the exact string sent to the database"、"a column rename fails the build"。问这句在告诉读者做什么或知道什么，然后写那个。如果没法把它重述成一条具体指令、事实或数字，就删掉。
28. **拆开或缩短密集句。** 读者要回头重读才能解析一句时，把它拆成两句，或砍掉从句。一句一个想法。
29. **主动语态。** 优先用它。抓 "is/are/was/were + 过去分词"，点出施动者："queries are validated" 改成 "the compiler validates queries"，"the file is parsed by the loader" 改成 "the loader parses the file"。只有在施动者未知、或确实不重要时，被动才可以。
30. **砍掉副词，或换更强的动词。** "runs quickly" 改成 "is fast"，或给出数字。"significantly improves" 改成量出来的差值。一个副词在撑着一个弱动词，说明动词不对。
31. **优先用朴素的词。** "utilize" 改成 "use"，"leverage" 改成 "use"，"facilitate" 改成 "help"，"numerous" 改成 "many"，"in the event that" 改成 "if"。更花哨的同义词很少更清楚。
