# 部署手册：从零把 DSH Gateway 跑起来

这份文档面向第一次接触本工具的人。按顺序做完五个阶段，平板就能通过一个网址、用账号密码进入你电脑上的 DSH。

每一阶段末尾都有「做完怎么确认」，不通过就不要进下一阶段。

文中尖括号是占位符，替换成你自己的值：

| 占位符 | 含义 | 例子 |
|---|---|---|
| `<服务器IP>` | 有公网 IP 的服务器 | `203.0.113.10` |
| `<域名>` | 解析到服务器的域名，可先不配 | `dsh.example.com` |
| `<服务器用户>` | 服务器上能 sudo 的账号 | `deploy` |
| `<网关账号>` | 你登录网关用的账号 | — |

---

## 拓扑

```
平板 ──https──▶ 服务器 :443 nginx ──http──▶ 127.0.0.1:18080
                                              │（sshd 开的转发口）
                                              ▼
                                         SSH 反向隧道
                                              ▼
                        你的电脑 127.0.0.1:8080 网关 ──▶ 127.0.0.1:3080 DSH Web
```

三点要记住：

1. **你的电脑是终点**。会话、文件、模型配置都在它上面，服务器不存副本。
2. **网关在你电脑上**。服务器只负责让外面够得着，不参与认证。
3. **18080、8080、3080 都只绑 `127.0.0.1`**。公网唯一入口是服务器的 443。

---

## 阶段 0：本机先跑通

先在不需要服务器的情况下，确认网关能工作。

### 0.1 准备

- Node.js 20+（`node -v` 确认）。网关零依赖，不需要 `npm install`。
- DSH 至少启动过一次。检查：

```bash
ls ~/.dsh/.credentials.yaml
```

文件不存在就先把 DSH 跑一次（桌面端或 `dsh --profile web` 都行），它会自动生成。

### 0.2 起 DSH Web

DSH 桌面端不开 HTTP 端口，要用命令行起一个 Web 实例：

```bash
dsh --profile web --host 127.0.0.1 --port 3080 --no-open
```

没装 `dsh` 命令（只用桌面端安装包）时，用 Electron 以纯 Node 模式跑包内的 CLI。以 Windows 为例，两个路径按你的安装位置替换：

```powershell
$env:ELECTRON_RUN_AS_NODE=1
& "C:\Users\<你>\AppData\Local\Programs\DeepSeek Harness\DeepSeek Harness.exe" `
  --expose-internals `
  "C:\Users\<你>\AppData\Local\Programs\DeepSeek Harness\resources\app.asar\dsh\node_modules\@deepseek-ai\dsh-desktop-host\lib\cli.js" `
  --profile web --host 127.0.0.1 --port 3080 --no-open
```

- `ELECTRON_RUN_AS_NODE=1` 不能漏，否则会被当成「再开一次桌面端」，把已有窗口调到前台。
- 启动后会打印一条带 `?token=` 的地址。**这个 token 不需要记**，网关不依赖它。
- `--host 127.0.0.1` 是必须的，不要改成 `0.0.0.0`。
- 和桌面端共用同一个 `~/.dsh`，会话互通；这个 Web 实例会跳过与当前版本不兼容的插件，桌面端的插件仍齐全。

### 0.3 初始化账号并体检

```bash
cd tools/dsh-gateway
node src/cli.js init --user <网关账号>     # 交互输入密码
node src/cli.js check
```

`check` 的输出应该以这句结尾：

```
上游：200，DSH 接受了网关代签的 Cookie
```

如果不是 200，按输出提示处理，别往下走：

| 输出 | 原因 |
|---|---|
| 401 | 网关读到的凭据文件不是 DSH 实际用的那个（`DSH_HOME` 环境变量不同） |
| 403 | DSH 的 Host 栅栏拒了。确认 `upstream` 里的 host:port 就是 DSH 监听的地址 |
| 连不上上游 | DSH Web 没起，或端口不对 |

### 0.4 启动网关

```bash
node src/server.js
```

浏览器打开 `http://127.0.0.1:8080`，应该看到登录页；登录后是原版 DSH 界面。

### 0.5 确认

| 检查 | 期望 |
|---|---|
| `curl -o /dev/null -w '%{http_code}' -H 'Accept: text/html' http://127.0.0.1:8080/` | `302` |
| 浏览器打开 `/login` | 200，深色登录页 |
| 输错密码 | 提示「账号或密码不对」，连续 5 次锁 10 分钟 |
| 输对密码 | 进入 DSH 原版界面，能发消息、能看工具卡片 |

> 这一步 `secureCookies` 应为 `false`（默认值）。等阶段 3 上了 HTTPS 再改成 `true`。

---

## 阶段 1：服务器装反向代理

### 1.1 装 nginx

```bash
sudo apt install nginx          # Debian/Ubuntu
sudo dnf install nginx          # RHEL/CentOS 系
```

确认没占用 443：`sudo ss -ltnp | grep -E ':(80|443)\b'`。已被别的东西占用时，先决定是复用还是换端口——**不要**再起第二个 Web 服务器抢端口。

### 1.2 写站点配置

拿 [deploy/nginx-dsh.conf](deploy/nginx-dsh.conf)，把 `server_name` 换成你的域名，放到 `/etc/nginx/conf.d/dsh.conf`。

两处不能省，删了会出问题：

- `map $http_upgrade $connection_upgrade` —— 没有它，下面引用 `$connection_upgrade` 会报错；有了它 DSH 的实时消息才转得出去。
- `proxy_set_header Upgrade` / `Connection` —— 缺了表现为页面能开、内容不动。

先用 HTTP 验证也能跑，把 443 那段注释掉、只留 80 即可。

```bash
sudo nginx -t && sudo systemctl reload nginx
```

### 1.3 放行端口

安全组 / 防火墙放行入方向 **80** 和 **443**。

**不要**放行 18080——它只绑在服务器本机，放行了也没有服务监听，反而容易误以为自己暴露了。

### 1.4 确认

```bash
curl -sI http://127.0.0.1/ | head -3
```

此时应返回 **502**。这是正确的：nginx 在跑，但上游 `127.0.0.1:18080` 还不存在（隧道没建）。502 说明阶段 1 完成。

---

## 阶段 2：建立反向隧道

隧道让「服务器本机的 18080」等于「你电脑上的 8080」。

### 2.1 生成专用密钥

在**你的电脑**上执行，不要复用已有密钥：

```bash
ssh-keygen -t ed25519 -N "" -f ~/.ssh/id_ed25519_dsh -C "dsh-tunnel"
```

### 2.2 装到服务器

把 `~/.ssh/id_ed25519_dsh.pub` 的内容追加到服务器的 `~/.ssh/authorized_keys`，然后收紧权限：

```bash
chmod 700 ~/.ssh && chmod 600 ~/.ssh/authorized_keys
```

### 2.3 建立隧道

```bash
ssh -N -T -i ~/.ssh/id_ed25519_dsh \
    -o IdentitiesOnly=yes \
    -o ExitOnForwardFailure=yes \
    -o ServerAliveInterval=30 \
    -o ServerAliveCountMax=3 \
    -R 127.0.0.1:18080:127.0.0.1:8080 \
    <服务器用户>@<服务器IP>
```

三个参数各有作用，都不要省：

| 参数 | 作用 |
|---|---|
| `-R 127.0.0.1:18080:127.0.0.1:8080` | 服务器 18080 → 你电脑 8080。**目标是网关，不是 DSH 的 3080** |
| `ExitOnForwardFailure=yes` | 端口被占时立刻退出，而不是连上去但转发不生效 |
| `ServerAliveInterval=30` | 每 30 秒探活，网络切换后能发现断线 |

> 服务器 sshd 的 `GatewayPorts no`（默认值）保证远程端口只绑 `127.0.0.1`。这是安全前提，不要为了省事改成 `yes`。

### 2.4 确认

在**服务器**上：

```bash
ss -ltn | grep 18080
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:18080/
```

- 看到 `127.0.0.1:18080` 监听 → 隧道通了。
- `curl` 返回 **401** → 正常，网关要求登录。
- 返回 502 → 隧道没起来，回到 2.3 看报错。

此时从外网访问 `http://<服务器IP>` 应该已经能看到登录页（HTTP 明文，仅供验证，不要登录）。

---

## 阶段 3：域名与证书

没有域名也能跑（用 IP + 自签证书），但**安卓 Chrome 对自签证书很严格**，可能直接拒绝页面。要让平板稳定使用，这一步基本是必需的。

### 3.1 解析域名

在 DNS 服务商加一条 A 记录：`<域名>` → `<服务器IP>`。

```bash
dig +short <域名>
```

能返回服务器 IP 才继续。

### 3.2 签证书

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d <域名>
```

它会自动改写 nginx 配置、加 80→443 跳转、装续期定时器。确认续期已启用：

```bash
systemctl list-timers | grep certbot
```

### 3.3 改成公网部署模式

回到你电脑上的网关配置（默认在工作区的 `dsh-deploy/dsh-gateway/config.json`），改两项：

```json
{
  "secureCookies": true,
  "trustProxy": true
}
```

然后重启网关。

| 项 | 为什么 |
|---|---|
| `secureCookies` | 登录 Cookie 带 `Secure`，只在 HTTPS 下发送。开着它，明文 HTTP 链路上不会泄露会话 |
| `trustProxy` | 经 nginx 转发后，网关看到的来源 IP 全是 `127.0.0.1`。不开这项，一个人输错五次密码会锁住所有人 |

> `trustProxy` 依赖「前置代理会覆盖 `X-Forwarded-For`」。阶段 1 的 nginx 配置用的是 `$remote_addr`（覆盖而非追加），正好满足。

### 3.4 确认

```bash
curl -sI https://<域名> | head -3
```

期望 `302`。

> 注意：`secureCookies: true` 之后，用局域网 IP（如 `http://192.168.1.5:8080`）访问网关会登录不上。浏览器把 `localhost` / `127.0.0.1` 当作安全上下文，本机访问通常仍可用；局域网 IP 不行。本地调试时临时改回 `false`。

---

## 阶段 4：让三样东西常驻

阶段 0 到 3 里起的三样都是前台进程，关终端或重启电脑就没了：

| 进程 | 端口 | 启动方式 |
|---|---|---|
| DSH Web | 3080 | `dsh --profile web ...` |
| 网关 | 8080 | `node src/server.js` |
| SSH 隧道 | — | `ssh -N -R ...` |

用系统自带的计划任务把它们拉起，不要用会弹窗的方式。

### Windows

任务计划程序 → 创建任务 → 触发器「登录时」→ 操作「启动程序」：

| 任务 | 程序 | 参数 |
|---|---|---|
| DSH Web | 你的 dsh 启动器 | `--profile web --host 127.0.0.1 --port 3080 --no-open` |
| 网关 | `node.exe` | `src\server.js`（起始于设为工具目录） |
| 隧道 | `powershell.exe` | `-WindowStyle Hidden -ExecutionPolicy Bypass -File <路径>\start-ssh-tunnel.ps1` |

隧道脚本 [deploy/start-ssh-tunnel.ps1](deploy/start-ssh-tunnel.ps1) 自带 5 秒重连循环，服务器地址从环境变量 `DSH_TUNNEL_SERVER` 读（形如 `user@host`）。

### macOS / Linux 服务器侧网关

需要时用 `systemd`/`launchd` 写 unit，要点相同：指定工作目录、`Restart=always`、日志落到固定文件。

### 确认

重启电脑后不做任何手动操作，平板打开 `https://<域名>` 应直接看到登录页。

---

## 阶段 5：收尾加固

| 项 | 做法 | 为什么 |
|---|---|---|
| 限制隧道密钥 | 在服务器 `authorized_keys` 里该行前加 `restrict,port-forwarding,permitlisten="127.0.0.1:18080"` | 默认这把密钥能登录 shell。加了以后它只能做这一条转发 |
| 换掉临时密码 | `node src/cli.js init --user <账号> --force` | 初始化时用的密码可能留在命令历史里 |
| 吊销已登录设备 | 删掉 `data/session.key` 并重启网关 | 所有已签发的登录 Cookie 一起失效 |
| 检查开放端口 | 服务器只放行 80、443、SSH | 其余一律不对外 |

---

## 验收清单

全部通过才算部署完成。每条都能直接观察：

- [ ] 匿名打开 `https://<域名>` → 302 到登录页
- [ ] 登录页能提交，输错提示「账号或密码不对」
- [ ] 输对后进入原版 DSH（标题栏 `DeepSeek Harness`，左侧会话列表）
- [ ] 页面里发一条消息，流式输出正常到达
- [ ] 工具卡片（读文件、改文件）显示正常
- [ ] WebSocket 通：`/api/remote.mux` 返回 101（下面给命令）
- [ ] 断网 30 秒再恢复，页面自动重连
- [ ] 重启电脑后无需手动操作即可访问

WebSocket 单独验一条（在服务器上跑）：

```bash
curl -sk -i -b <登录后的 cookie 文件> --http1.1 --max-time 5 \
  -H 'Connection: Upgrade' -H 'Upgrade: websocket' \
  -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' \
  -H 'Sec-WebSocket-Version: 13' \
  https://127.0.0.1/api/remote.mux | head -2
```

首行是 `HTTP/1.1 101 Switching Protocols` 才算通。走 HTTP/2 访问同一个地址会返回 404，正常。

---

## 排障

按现象定位到阶段，比逐个猜快。

| 现象 | 阶段 | 查什么 |
|---|---|---|
| 域名打不开、连接超时 | 阶段 1 | 安全组是否放行 443；`ss -ltnp \| grep 443` |
| **502 Bad Gateway** | 阶段 2 | 隧道断了。服务器 `ss -ltn \| grep 18080` 无输出 → 隧道没连 |
| 证书警告 | 阶段 3 | 还在用自签证书，或证书过期：`certbot certificates` |
| 登录页能开，登录提交后仍回登录页 | 阶段 3 | `secureCookies: true` 但链路是 HTTP；或系统时间偏差过大 |
| 登录成功但白屏、内容不动 | 阶段 1 | nginx 没转发 `Upgrade`；或 DSH 的 3080 没起 |
| 网关 403 | 阶段 0 | Host 栅栏。`node src/cli.js check` 看 authority 是否等于 DSH 实际监听地址 |
| 一人输错密码，所有人都被锁 | 阶段 3 | `trustProxy` 没开，限流按 nginx 的 IP（127.0.0.1）计数 |
| 重启电脑后全部失效 | 阶段 4 | 三样进程都没自启 |
| 局域网 IP 登录不上 | 阶段 3 | `secureCookies: true` 时非 HTTPS 不发送 Cookie，属预期 |

---

## 迭代指引

改这个工具时，先看改动落在哪一层：

| 想改什么 | 改哪里 |
|---|---|
| 登录页外观、文案 | `src/login-page.js`（自包含 HTML，无构建步骤） |
| 登录逻辑、限流阈值、会话时长 | `src/server.js` 顶部常量与 `handleLogin`；`src/session.js` |
| 密码哈希算法 | `src/auth.js`（当前 scrypt N=16384,r=8,p=1） |
| 代签 DSH Cookie 的算法 | `src/dsh-cookie.js`。改动前先跑 `node src/cli.js check` 确认 DSH 仍接受 |
| 新增配置项 | `src/config.js` 的 `DEFAULTS` + `resolveConfig` + `config.example.json` + README 配置表 |
| 反向代理行为（改哪些头、剥什么） | `src/server.js` 的 `forwardHeaders` / `serializeUpgrade` / `buildUpstreamCookie` |
| 新增 CLI 子命令 | `src/cli.js` 的 `main()` 分支 + `usage()` |
| 部署模板 | `deploy/`（nginx 配置、隧道脚本） |

改完至少跑一次：

```bash
node test/smoke.test.js
```

它用一个**独立实现**校验 Cookie 的假上游，覆盖登录、代签、Host/Origin 改写、HTTP 与 WebSocket 转发。比连真 DSH 快，也能在没有 DSH 的环境跑。

改动涉及 DSH 的 Cookie 格式或 Host 栅栏时，追加一次真机验证：

```bash
node src/cli.js check      # 必须仍是 200
```

> 本仓库不存任何真实部署信息（IP、账号、密码、密钥）。那些在工作区的私有目录里，见 README 的「配置」一节。

---

## 相关文档

- [README.md](README.md) —— 配置项完整表、命令速查。
- [docs/remote-access-flow.html](docs/remote-access-flow.html) —— 浏览器打开，一次请求逐跳经过哪里，出问题时先看哪一段。
