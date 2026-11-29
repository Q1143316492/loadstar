## 问题

v1 用哪个模型、什么参数？

CLI 现在用 `deepseek` + `deepseek-v4-flash`、`max_tokens=1024`、`MODEL_CONTEXT_WINDOW=131072`。宠物大脑的用法不同：每轮会预取 git 事实、用只读工具翻文件，输出要求三句以内。

要定的是：模型、`max_tokens`、是否挂压缩、温度。

类型：grilling
状态：已解决
阻塞于：无

## 已知事实

- `llm/` 随包只有 DeepSeek 适配器；`ModelRegistry` 名字任意，但 provider 实现要自己写。
- key 只从 `UTAGENT_API_KEY` / `DEEPSEEK_API_KEY` 读。
- `AgentOptions(provider, model, max_tokens, temperature, max_retries, retry_backoff_s)`。
- `CompactionCapability` 需要 `LlmSummarizer(provider, provider_name, model)` 与 `CompactionOptions(context_window=…)`；窗口大小要和模型能力对齐，模型协商还没做。
- 输出要短，但「短」由提示词与客户端截断保证，不靠 `max_tokens` 硬切——`max_tokens` 太小会把句子截在半截。
- 与「成本上限」票相关：模型单价直接影响每轮花多少，但两件事可以分开定。

## 答案

- **provider / 模型**：`deepseek` + `deepseek-v4-flash`，与 CLI 默认一致，key 从 `UTAGENT_API_KEY` / `DEEPSEEK_API_KEY` 读。
- **`max_tokens=1024`**：只作单次请求上限；「三句以内」由人格提示词与客户端截断保证，不靠 `max_tokens` 硬切。
- **不挂压缩**：v1 每轮预取事实 + 只读工具，上下文增长慢；真需要时再加 `CompactionCapability`。
- **温度**：不设（用 provider 默认）。
- **provider 可注入**：`Brain(..., provider=...)` 给测试与将来的假 provider 用，单测因此不碰网络。
