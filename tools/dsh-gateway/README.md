# dsh-gateway

给 DeepSeek Harness 的 Web 加一道自己的门：**账号密码登录**，登录后原样进入 DSH 原版界面。

网关不重写界面，只做三件事：

1. 没登录时把请求挡在登录页；
2. 登录后按 DSH 的格式代签一个浏览器会话 Cookie（签名密钥读自 `~/.dsh/.credentials.yaml`），塞进转发给 DSH 的请求；
3. 把 DSH 的页面、静态资源、API 与 WebSocket 原样透传回来。

所以平板上看到的就是 DSH 自己的界面，你也不需要抄任何 token。

**第一次部署按 [DEPLOY.md](DEPLOY.md) 走**，它把本机、服务器、隧道、证书、常驻、验收分成五个阶段，每段都有「做完怎么确认」。本文件是配置项与命令的速查。

## 要求

- Node.js 20 或更高（只用内置模块，不需要 `npm install`）。
- DeepSeek Harness 至少启动过一次，`~/.dsh/.credentials.yaml` 里已经有 `client-connection/browser-session` 记录。
- 网关能访问到 DSH 的 Web 地址（默认 `http://127.0.0.1:3080`）。

## 在台式机上跑（推荐）

```bash
cd tools/dsh-gateway
node src/cli.js init --user 你的账号     # 交互输入密码
node src/cli.js check                    # 确认 DSH 接受网关代签的 Cookie
node src/server.js                       # 默认监听 http://127.0.0.1:8080
```

浏览器打开 `http://127.0.0.1:8080`，先看到登录页，登录后就是原版 DSH。

### Mac 通过 SSH 访问

网关留在台式机的回环地址，Mac 只开一条本地转发：

```bash
ssh -N -L 8080:127.0.0.1:8080 你的用户名@台式机地址
```

然后在 Mac 上打开 `http://127.0.0.1:8080`。公网暴露面为零，token 与签名密钥都不离开台式机。

## 在 Mac 上跑网关，连台式机的 DSH

适合网关进程本身就放在 Mac 的情况。分两步：让 Mac 能到台式机的 DSH，再把签名密钥带过去（只带这一个密钥，不碰 API key）。

**1. 建 SSH 隧道。** 先确认台式机 DSH 监听的地址：

```powershell
Get-NetTCPConnection -LocalPort 3080 | Select-Object LocalAddress, LocalPort
```

- 若监听 `127.0.0.1`：`ssh -N -L 3080:127.0.0.1:3080 用户@台式机`
- 若只监听局域网 IP（例如 `192.168.8.27`）：`ssh -N -L 3080:192.168.8.27:3080 用户@台式机`

**2. 导出签名密钥。** 在台式机的仓库里执行：

```bash
node src/cli.js dump-secret --out dsh-session.secret
scp 用户@台式机:/path/to/dsh-gateway/dsh-session.secret .
```

**3. 在 Mac 上配置。** `config.json` 里把上游指向隧道这一端：

```json
{
  "upstream": "http://127.0.0.1:3080",
  "secretFile": "./dsh-session.secret"
}
```

如果隧道转发到的是台式机的局域网 IP，再加一条 authority 覆盖，让 Host 与 Cookie 用 DSH 实际认的地址：

```json
{
  "upstream": "http://127.0.0.1:3080",
  "upstreamAuthority": "http://192.168.8.27:3080"
}
```

然后 `node src/cli.js check`、`node src/server.js`，Mac 浏览器打开 `http://127.0.0.1:8080`。

## 配置

配置文件默认放在工作区的私有部署目录（不在本仓库内）：

```
<工作区>/dsh-deploy/dsh-gateway/config.json
<工作区>/dsh-deploy/dsh-gateway/data/session.key
```

由 `init` 生成。也可用环境变量 `DSH_GATEWAY_CONFIG` 或 `--config <路径>` 指向别处，此时 `data/` 跟着配置文件所在目录走。

| 键 | 默认值 | 说明 |
|---|---|---|
| `listen.host` | `127.0.0.1` | 网关监听地址。局域网直连时才改成 `0.0.0.0`。 |
| `listen.port` | `8080` | 网关端口。 |
| `upstream` | `http://127.0.0.1:3080` | 网关实际连接的 DSH Web 地址。 |
| `upstreamAuthority` | 空 | 可选。改写发给 DSH 的 `Host` 与 Cookie authority，用于 SSH 隧道转发到别的地址时。 |
| `credentialsFile` | `~/.dsh/.credentials.yaml` | DSH 凭据文件，读其中的会话签名密钥。 |
| `secretFile` | 空 | 可选。只含签名密钥的文件；设置后不再读 `credentialsFile`。 |
| `username` | — | 登录账号。 |
| `passwordHash` | — | `init` 写入的 scrypt 哈希。 |
| `sessionDays` | `7` | 登录态有效期。 |
| `secureCookies` | `false` | 前置 HTTPS 后设为 `true`，让登录 Cookie 带 `Secure`。 |

## 常用命令

```bash
node src/cli.js init --user 账号   # 设置或重设账号密码（重设加 --force）
node src/cli.js check              # 检查凭据、上游与代签 Cookie
node src/cli.js dump-secret        # 只导出会话签名密钥
node src/cli.js url                # 打印登录地址
node src/server.js                 # 启动网关
node test/smoke.test.js            # 冒烟测试（假上游，独立校验 Cookie）
```

## 部署模板

`deploy/` 只有两个与具体机器无关的模板：

- `nginx-dsh.conf` —— 服务器反代到网关的 nginx 配置（域名用占位符）。
- `start-ssh-tunnel.ps1` —— 反向隧道重连脚本，服务器地址从 `DSH_TUNNEL_SERVER` 环境变量读。

真实 IP、服务器路径、账号等部署信息不放在本仓库，单独存放在工作区外的私有目录。

## 它怎么做到「不碰 token」

DSH 的 Web 鉴权是：启动时生成一次性的 launch token，访问时换成 30 天有效的签名 Cookie。Cookie 的签名密钥持久化在 `~/.dsh/.credentials.yaml` 的 `client-connection/browser-session` 里。

网关直接读这把密钥，按 DSH 的算法（`v1.<payload>.<HMAC-SHA256>`）在每次转发时签一个合法 Cookie。DSH 认为「这个浏览器已经认证过」，放行。launch token 全程没有出现，也不需要重启 DSH。

网关另外把 `Host` 改写成 DSH 认识的上游 authority（DSH 有 Host 信任栅栏），并剥掉 `Origin` 与自己的登录 Cookie，避免把网关的会话泄露给 DSH。

## 安全注意

- 默认只监听 `127.0.0.1`。要局域网直连才改 `0.0.0.0`，并确保网络可信。
- 上公网之前必须加 TLS（反向代理或隧道），并把 `secureCookies` 设为 `true`，否则账号密码是明文。
- `config.json`（含密码哈希）、`data/session.key`、`dsh-session.secret` 都是凭据，默认落在工作区外的私有部署目录；不要提交，也不要发到聊天里。
- 登录失败 5 次会锁 10 分钟；账号密码用 scrypt 存储。
- 签名密钥一旦泄露，等于能冒充 DSH 浏览器。删掉 `~/.dsh/.credentials.yaml` 里 `client-connection/browser-session` 那条记录并重启 DSH，会换一把新密钥，旧 Cookie 全部失效。

## 排错

| 现象 | 原因与处理 |
|---|---|
| `check` 返回 401 | 网关读的 `credentialsFile` 不是 DSH 进程实际用的 `~/.dsh`（`DSH_HOME` 不同）。 |
| `check` 返回 403 | DSH 的 Host 栅栏拒了。设 `upstreamAuthority` 为 DSH 实际监听/认可的 authority。 |
| 登录页能开，登录后白屏 | WebSocket 没通。确认 `upstream` 可达，且前置代理转发了 `Upgrade`；网关本身已支持。 |
| 重启 DSH 后网关 401 | DSH 换了签名密钥（例如删过 `browser-session` 记录）。重新跑 `check`；若用了 `secretFile`，重新导出。 |
| 端口被占 | 改 `listen.port`，或先停掉占用 8080 的进程。 |

## 文件

```
src/
  server.js      网关主进程：登录、会话、HTTP 与 WebSocket 反代
  cli.js         init / check / dump-secret / url
  config.js      配置解析与校验
  credentials.js 读 DSH 凭据或单独的密钥文件
  dsh-cookie.js  按 DSH 格式签浏览器会话 Cookie
  session.js     网关自己的登录会话（HMAC Cookie + 持久化密钥）
  auth.js        账号密码 scrypt 哈希
  login-page.js  登录页 HTML
test/
  smoke.test.js  假上游独立校验 Cookie、Host、Origin 与 WS 转发
```
