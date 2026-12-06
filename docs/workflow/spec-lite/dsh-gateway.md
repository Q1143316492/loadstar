# dsh-gateway（一次性清单）

## 要做

- 在 `tools/dsh-gateway/` 写一个零依赖 Node 网关：账号密码登录、会话 Cookie、未登录挡在登录页。
- 登录后透明反代原版 DSH Web：页面、静态资源、API、WebSocket 全部原样通过。
- 网关自己读 `~/.dsh/.credentials.yaml` 的签名密钥，按 DSH 格式代签会话 Cookie；用户不接触 token。
- 提供 `init`（设账号密码、生成网关会话密钥）与 `check`（检查密钥文件、上游可达）两个命令。
- README 写清两种跑法：网关跑在台式机（Mac 通过 SSH 本地转发访问）、网关跑在 Mac（SSH 隧道连台式机 DSH）。

## 验收

- 未登录访问 `/` 返回登录页；错误密码返回失败提示，不建立会话。
- 正确账号密码登录后访问 `/` 返回 DSH 原版 HTML；静态资源返回 200 而非 401/403。
- 经网关的 WebSocket 握手返回 101，且能收发消息。
- 用真实 DSH 实例验证：网关签出的 Cookie 被 DSH 接受，页面不是 401。
- 网关日志与页面不出现密码、签名密钥、DSH token。
