# 来源手册

why 技能每类可用证据各拉起一名调查者，每名读下面的一本来源手册。手册是常见 MCP 的具体示例；换成同一类别的其他 MCP 时自行适配。

| 类别 | 手册 | 它记录的示例 MCP |
|---|---|---|
| 版本控制历史 | [`sources/code-archaeology.md`](./sources/code-archaeology.md) | git、`gh` |
| issue / 工单追踪 | [`sources/linear.md`](./sources/linear.md) | Linear（适配 Jira、GitHub Issues、Plane、Shortcut） |
| 长文档 | [`sources/notion.md`](./sources/notion.md) | Notion（适配 Confluence、Google Docs、Coda） |
| 团队实时聊天 | [`sources/slack.md`](./sources/slack.md) | Slack（适配 Discord、Microsoft Teams、Mattermost） |
| 基础设施可观测性 | [`sources/datadog.md`](./sources/datadog.md) | Datadog（适配 New Relic、Honeycomb、Grafana、Splunk） |
| 错误 / 异常追踪 | [`sources/sentry.md`](./sources/sentry.md) | Sentry（适配 Rollbar、Bugsnag、Airbrake） |
| 产品分析仓库 | [`sources/databricks.md`](./sources/databricks.md) | Databricks SQL（适配 Snowflake、BigQuery、ClickHouse、dbt） |

横切：

- [`sources/incident-postmortem.md`](./sources/incident-postmortem.md)。目标代码看起来是防御性的（判空、重试、超时、限流、功能开关、出站守卫、OOM 处理器）时加上它。
