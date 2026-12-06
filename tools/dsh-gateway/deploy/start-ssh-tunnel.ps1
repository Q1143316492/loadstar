# SSH 反向隧道模板：把服务器的 127.0.0.1:<远端端口> 指向本机网关。
# 真实地址不放在仓库里。启动前设置环境变量，或把值填进下面的变量。
#
#   $env:DSH_TUNNEL_SERVER = 'user@your-server-ip'
#   $env:DSH_TUNNEL_KEY    = "$env:USERPROFILE\.ssh\id_ed25519_dsh"
#
# 断线 5 秒重连。用任务计划程序「登录时」启动，隐藏窗口。

$ErrorActionPreference = 'Continue'

$ssh = 'C:\Windows\System32\OpenSSH\ssh.exe'
$server = $env:DSH_TUNNEL_SERVER
$key = if ($env:DSH_TUNNEL_KEY) { $env:DSH_TUNNEL_KEY } else { "$env:USERPROFILE\.ssh\id_ed25519_dsh" }

if (-not $server) {
    Write-Error '未设置 DSH_TUNNEL_SERVER（形如 user@host）。'
    exit 1
}

while ($true) {
    & $ssh -N -T `
        -i $key `
        -o IdentitiesOnly=yes `
        -o BatchMode=yes `
        -o ExitOnForwardFailure=yes `
        -o ServerAliveInterval=30 `
        -o ServerAliveCountMax=3 `
        -R 127.0.0.1:18080:127.0.0.1:8080 `
        $server
    Start-Sleep -Seconds 5
}
