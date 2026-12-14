# Databricks 分析与系统表

## 这一来源包含什么

Databricks 是产品分析、数据管道与仓库遥测那一层。它是 Datadog 的补充：Datadog 是*基础设施 / 运行时*视角，Databricks 是*产品 / 数据*视角（用户做了什么、跑过哪些实验、功能用量怎么演化、某个阈值常量从哪来）。

- **产品分析事件。** `your_warehouse.events.analytics_track_event`（原始表）以及 `<your_analytics_db>.<schema>.<table>` 里去重、强类型的逐事件 dbt 模型。用户行为：功能调用、点击、接受 / 拒绝、提交、客户端上报的错误。
- **用量与计费事件。** `your_warehouse.events.usage_event` / `<your_analytics_db>.<schema>.stg_usage_events`；`your_warehouse.events.raw_model_event` / `<your_analytics_db>.<schema>.stg_raw_model_events`。用于成本或用量驱动的决定。
- **实验 / 功能开关数据。** 暴露表与结果表。**schema 是各公司自定的。** 先 `SHOW TABLES` 试探，别假设表名。
- **系统表。** `system.query.history`、`system.compute.warehouses`、`system.billing.*`、`system.access.audit`。回答「这个查询很贵吗」「有多少人跑过它」「仓库负载什么时候涨的」。
- **dbt 血缘。** `<your_analytics_db>.<schema>` 里的模型揭示哪些管道依赖某张表 / 某个字段；上游变更经常促成下游代码变更。
- **Databricks notebook。** 工程师在改代码之前写的探索性分析。**SQL MCP 查不了。** 怀疑理由住在 notebook 里，就把它点名成缺口。

## 怎么查

用 Databricks SQL MCP。主要工具：`execute_sql_read_only`。它返回 `statement_id` 时，用 `poll_sql_result` 轮询，不要重跑。

**查之前先定向。** schema 是各公司自定的；相信表名之前先试探：

```sql
SHOW TABLES IN <your_analytics_db>.<schema> LIKE '*<keyword>*';
DESCRIBE TABLE <your_analytics_db>.<schema>.stg_<event>;
```

**每个查询都要限定时间。** 这些表很大，不限范围的扫描会超时。按 `_timestamp`（事件）或 `start_time`（`system.query.history`）过滤，窗口夹住发布日期，通常前后各约 30 天，只有强理由才放宽。

**优先用类型化的 dbt 模型，而不是原始表。** `<your_analytics_db>.<schema>.<table>` 去重、有类型、liquid-clustered；`your_warehouse.events.analytics_track_event` 有重复和没类型的 `properties_json`。模型名模式：`stg_<source>_<event_name_with_underscores>`，其中 `<source>` 是 `app`、`backend`、`website` 或 `cli`。完整映射见 `databricks-use-dbt-models` 技能。只在还没有 dbt 模型、或需要刚产生还在 dbt 刷新延迟里的数据时，才退回原始表。

**类型化 dbt 模型上的字段惯例**（知道这些能省一轮 `DESCRIBE`）：

- `_timestamp`、`_id`、`_auth_id`、`_request_id`、`event_name`。每个模型都有
- `properties_<name>`。有类型的、下划线命名的事件属性（`properties_entrypoint`、`properties_size_bytes`……）
- `context_team_id`、`context_client_version`、`context_country`、`context_client_os`。预先抽出来的客户端上下文

### 通常有收获的排查模式

挑与目标匹配的表 + 列组合：

1. **事件用量轨迹。** 相关 `stg_*` 模型在 PR 合并前后 ±30 天窗口里的每日计数。在一两天内从零阶跃到稳定量，是「这个 PR 上线了该功能」的强旁证。衰减到零意味着废弃或删除。
2. **护栏 / 防御性检查的来历。** PR *之前* 14 天里相关 `properties_<name>` 列的分布（中位 / p99 / 最大）。p99 与目标的阈值常量吻合，说明这个数字是从数据里选出来的。
3. **实验 / 功能开关查找。** `SHOW TABLES ... LIKE '*experiment*'` 找暴露表，再按相关开关 key 在 PR 日期前后拉各变体的暴露计数。
4. **迁移、回填或性能重写的查询历史证据。** `system.query.history` 按 `statement_text ILIKE '%<table_or_symbol>%'` 过滤，配一个很紧的 `start_time` 窗口，浮出很可能促成改动的昂贵查询（按 `total_duration_ms` 排序，或聚合 `SUM(read_bytes)`、`COUNT(*)`）。
5. **dbt 血缘。** 目标从 `<your_analytics_db>.<schema>` 的某个模型读或写，这个模型自身（在这个仓库里的）git 历史常常带着理由。把这条线索交回 git 调查者，不要自己去追。

## 这里的好证据长什么样

除了上面的模式形状：

- 某个错误分类事件的计数在一次防御性代码 PR 之后几天降到接近零。说明该 PR 解决了那类错误
- 暴露表里一行点名了目标的功能开关 key，在 PR 发布日前后有「已上线」/「已结束」的决定

## 常见坑

- **埋点 ≠ 起因。** 一个事件存在，说明有人在乎到把它记下来，不说明目标代码*因为*它存在。声称因果之前，先配上 git 调查者的 PR / 提交引用。
- **埋点静默变更。** 事件量的阶跃可能是新事件开始被记录，而不是用户行为变了。把斜率当功能上线信号之前，先查同一窗口有没有埋点 PR。
- **schema 漂移。** 事件属性会演化；今天类型化 dbt 模型上的列，写目标代码时可能还不存在。更早的数据可能只在原始 `properties_json` 里带着该属性。
- **dbt 刷新延迟。** `<your_analytics_db>.<schema>.*` 按计划重建（常是每小时 / 每天）。最近几小时的事件退回 `your_warehouse.events.*` 并按 `_id` 去重。
- **各公司自定的表。** 实验、功能开关、计费、用量表都不同。报告一个你从未确认过存在的表的结果，是经典失败模式。先 `SHOW TABLES` / `DESCRIBE TABLE`。
- **保留期断崖。** 相关窗口早于表的保留期或 dbt 模型的创建日期，那是**缺口**，不是空结果。明确点名，免得综合者把「没结果」读成「没活动」。
- **notebook 查不了。** SQL MCP 看不到 Databricks notebook。怀疑理由住在那里面，就返回一个缺口。

## 要返回什么

每条相关发现：

- 类型（产品事件 / 实验暴露 / 用量或计费事件 / 系统表行 / dbt 模型）
- 完全限定表名和你跑的原始查询
- 查询的时间窗口
- 紧凑的数值摘要（计数、分位、首现 / 末现时间）。**不要贴原始行。**
- 与目标发布日的时间关联（例如「首行 2024-08-15；PR #49074 合并于 2024-08-14」）
- 相关性与强度：直接 / 旁证 / 弱
