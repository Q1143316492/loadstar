# Datadog 遥测

## 这一来源包含什么

Datadog 保存的是运行时记录：生产里实际发生了什么，而不是计划了什么或讨论过什么。

- **指标。** 团队埋点的 counter、gauge、histogram。一个指标的*存在*本身就是证据：有人觉得这个数字值得盯。
- **监控与告警。** 团队认定值得叫醒人的条件。一个在 `rate_limit_hit > 10/min` 上触发的监控，是团队担心过那个阈值的直接证据。
- **仪表盘。** 精心整理的视图。图表告诉你团队认为一个子系统的什么重要。
- **APM trace 与 span。** 请求级的运行时数据。适合回答「为什么这么慢」「这里为什么有个超时」。
- **日志。** 大容量的事件记录。常包含促成防御性代码的错误条件。
- **事故。** 带时间线、关联复盘的正式事故记录。
- **notebook。** 探索性调查；常带着假设与分析。

Datadog 回答「写这段代码的那段时间里，生产现实是什么样的」，这常常解释了代码的形状。

## 怎么查

用 Datadog MCP。先宽，再收窄。

1. **确定所属服务。**

   ```
   search_datadog_services (filter by name or team)
   search_datadog_service_dependencies (see upstream/downstream)
   ```

2. **先看仪表盘和监控。它们告诉你团队在乎什么。**

   ```
   search_datadog_dashboards (query: feature name, service name, symbol)
   search_datadog_monitors   (same queries)
   ```

   某个仪表盘或监控覆盖目标时，记下它的查询与被盯的阈值。这个阈值常常就是「为什么这里卡在 N」的答案。

3. **目标周围的指标。**

   ```
   search_datadog_metrics (by name pattern, e.g., the feature or symbol)
   get_datadog_metric_context (metadata: description, units, tags)
   get_datadog_metric (timeseries; "was there a spike around the PR date?")
   ```

   把指标轨迹与目标的加入 / 修改日期对上，是强支撑证据：「`payment_timeout` 指标在 2023-11-03 尖峰，重试逻辑在 2023-11-06 合并。」

4. **日志。收窄，别倾倒。**

   ```
   search_datadog_logs (raw log patterns near the target, set use_log_patterns=true)
   analyze_datadog_logs (SQL-style aggregations, only when you need counts)
   ```

   用符号、错误串或功能名搜。**强烈偏好限定时间的查询**（例如改动前后 30 天）。日志量很大；不限范围的搜索浪费时间，还可能超时。

5. **APM span 与 trace。**

   ```
   aggregate_spans    (stats: "how often does this endpoint fail?")
   search_datadog_spans (inspect individual spans)
   get_datadog_trace  (a specific trace ID)
   ```

   用于超时、重试、慢路径和跨服务行为。

6. **事故。**

   ```
   search_datadog_incidents (by title, team, date range)
   get_datadog_incident     (full detail for a specific incident)
   ```

   目标看起来是防御性的，就搜它加入前后的事故。时间线里写着「为 X 加了防御检查」的事故记录，几乎是直接证据。

## 这里的好证据长什么样

- 一个监控的查询与阈值与代码强制的约束吻合（代码卡在 100；监控在请求超过 100/min 时告警）
- 目标作者建的仪表盘，widget 对应代码度量或防的东西
- 指标显示代码合并前生产刚尖峰过，合并后稳定
- 事故记录提到目标代码、同样的符号或同样的错误串
- 日志显示防御性代码要防的那种错误模式，时间戳在改动之前的窗口里

## 常见坑

- **相关不等于因果。** PR 前尖峰、PR 后稳定，是暗示性的，不是决定性的。同一窗口可能还落了别的改动。查相邻的 PR。
- **对你找到的图表过拟合。** Datadog 的可视化是*人*做的，反映了那个人的框定。一张叫「重试成功率」的图是团队在乎重试成功率的证据，不是某一行代码为什么存在的证据。
- **消失的遥测。** 指标可能被改名、删除，或保留期很短。找不到相关窗口的数据，那是缺口，不是空结果。
- **规模下的噪声。** 用常见字符串搜日志会返回上千条匹配。按服务、tag、时间狠狠收窄。用 `analyze_datadog_logs` 聚合，而不是倾倒原始日志。
- **埋点 ≠ 起因。** 指标的存在说明有人在乎到去度量某个东西，不说明代码是*因为*它加的。与提交 / PR 日期交叉对照。

## 要返回什么

每条相关条目：

- 类型（仪表盘 / 监控 / 指标 / 日志模式 / trace / 事故 / notebook）
- 标题或名字
- 链接或标识（仪表盘 ID、监控 ID、指标名、事故 ID）
- 负责人 / 作者与创建 / 修改日期
- 与问题有关的具体条件、查询或原句（尽量原样引用）
- 相关性：这对目标代码暗示什么，联系有多强
