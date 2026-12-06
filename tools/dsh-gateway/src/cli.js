'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const https = require('node:https');

const { DEFAULT_CONFIG, DEFAULTS, loadConfig } = require('./config');
const { readDshSecret, readSecretFile } = require('./credentials');
const { authorityFromUpstream, cookieName, hostHeaderFromUpstream, mintDshCookie } = require('./dsh-cookie');
const { hashPassword } = require('./auth');
const { loadOrCreateSessionKey } = require('./session');
const { encode } = require('./base64url');

function usage() {
  console.log(`用法：
  node src/cli.js init [--user 账号] [--force]   设置账号密码，写入 config.json
  node src/cli.js check                          检查凭据文件、上游与代签 Cookie
  node src/cli.js dump-secret [--out 文件]       导出 DSH 会话签名密钥（网关与 DSH 不同机时用）
  node src/cli.js url                            打印登录地址
`);
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--user') args.user = argv[++i];
    else if (token === '--force') args.force = true;
    else if (token === '--config') args.config = argv[++i];
    else if (token === '--out') args.out = argv[++i];
    else args._.push(token);
  }
  return args;
}

let pipedInput = '';
const pipedResolvers = [];

function drainPipedInput() {
  while (pipedResolvers.length > 0) {
    const index = pipedInput.indexOf('\n');
    if (index === -1) return;
    const line = pipedInput.slice(0, index).replace(/\r$/, '');
    pipedInput = pipedInput.slice(index + 1);
    pipedResolvers.shift()(line);
  }
}

function readPipedLine() {
  const index = pipedInput.indexOf('\n');
  if (index !== -1) {
    const line = pipedInput.slice(0, index).replace(/\r$/, '');
    pipedInput = pipedInput.slice(index + 1);
    return Promise.resolve(line);
  }
  return new Promise((resolve) => {
    pipedResolvers.push(resolve);
    const stdin = process.stdin;
    if (pipedResolvers.length === 1) {
      stdin.setEncoding('utf8');
      stdin.on('data', (chunk) => {
        pipedInput += chunk;
        drainPipedInput();
      });
    }
    stdin.resume();
  });
}

function readLine(prompt) {
  process.stdout.write(prompt);
  if (!process.stdin.isTTY) return readPipedLine();
  return new Promise((resolve) => {
    const stdin = process.stdin;
    stdin.resume();
    stdin.setEncoding('utf8');
    const onData = (chunk) => {
      stdin.pause();
      stdin.removeListener('data', onData);
      resolve(chunk.replace(/\r?\n$/, ''));
    };
    stdin.on('data', onData);
  });
}

function readSecret(prompt) {
  const stdin = process.stdin;
  if (!stdin.isTTY) {
    process.stdout.write(prompt);
    return readPipedLine();
  }

  return new Promise((resolve) => {
    process.stdout.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';

    const cleanup = () => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener('data', onData);
    };

    const onData = (chunk) => {
      for (const char of chunk) {
        if (char === '\r' || char === '\n' || char === '\u0004') {
          cleanup();
          process.stdout.write('\n');
          resolve(value);
          return;
        }
        if (char === '\u0003') {
          cleanup();
          process.stdout.write('\n');
          process.exit(130);
        }
        if (char === '\u007f' || char === '\b') {
          if (value.length > 0) {
            value = value.slice(0, -1);
            process.stdout.write('\b \b');
          }
          continue;
        }
        if (char >= ' ') {
          value += char;
          process.stdout.write('*');
        }
      }
    };

    stdin.on('data', onData);
  });
}

function readExistingConfig(configPath) {
  if (!fs.existsSync(configPath)) return {};
  try {
    return JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch {
    return {};
  }
}

async function init(args) {
  const configPath = args.config ? path.resolve(args.config) : DEFAULT_CONFIG;
  const existing = readExistingConfig(configPath);

  if (existing.passwordHash && !args.force) {
    console.error(`[dsh-gateway] ${configPath} 已经有账号密码；要重设请加 --force`);
    process.exit(1);
  }

  let username = args.user ?? existing.username;
  if (!username) username = (await readLine('账号：')).trim();
  if (!username) {
    console.error('[dsh-gateway] 账号不能为空');
    process.exit(1);
  }

  const password = await readSecret('密码：');
  if (!password) {
    console.error('[dsh-gateway] 密码不能为空');
    process.exit(1);
  }
  const again = await readSecret('再输一次：');
  if (password !== again) {
    console.error('[dsh-gateway] 两次输入的密码不一致');
    process.exit(1);
  }

  const config = {
    listen: existing.listen ?? DEFAULTS.listen,
    upstream: existing.upstream ?? DEFAULTS.upstream,
    upstreamAuthority: existing.upstreamAuthority ?? DEFAULTS.upstreamAuthority,
    credentialsFile: existing.credentialsFile ?? DEFAULTS.credentialsFile,
    secretFile: existing.secretFile ?? DEFAULTS.secretFile,
    username,
    passwordHash: hashPassword(password),
    sessionDays: existing.sessionDays ?? DEFAULTS.sessionDays,
    secureCookies: existing.secureCookies ?? DEFAULTS.secureCookies,
    trustProxy: existing.trustProxy ?? DEFAULTS.trustProxy
  };

  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);
  try {
    fs.chmodSync(configPath, 0o600);
  } catch {
    // Windows 上 chmod 基本无效，忽略
  }

  console.log(`[dsh-gateway] 已写入 ${configPath}`);
  console.log('[dsh-gateway] 下一步：node src/cli.js check，然后 node src/server.js');
}

function requestUpstream(config, headers) {
  return new Promise((resolve, reject) => {
    const url = config.upstreamUrl;
    const module = url.protocol === 'https:' ? https : http;
    const req = module.request({
      protocol: url.protocol,
      hostname: url.hostname,
      port: Number(url.port || (url.protocol === 'https:' ? 443 : 80)),
      method: 'GET',
      path: '/',
      headers
    }, (res) => {
      res.resume();
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers }));
    });
    req.on('error', reject);
    req.end();
  });
}

async function check(args) {
  let config;
  try {
    config = loadConfig({ configPath: args.config ? path.resolve(args.config) : undefined });
  } catch (err) {
    console.error(`[dsh-gateway] ${err.message}`);
    process.exit(1);
  }

  let secret;
  try {
    secret = config.secretFile ? readSecretFile(config.secretFile) : readDshSecret(config.credentialsFile);
  } catch (err) {
    console.error(`[dsh-gateway] ${err.message}`);
    process.exit(1);
  }

  const authoritySource = config.upstreamAuthorityUrl ?? config.upstreamUrl;
  const authority = authorityFromUpstream(authoritySource.href);
  const minted = mintDshCookie({ secret, authority });
  loadOrCreateSessionKey(config.sessionKeyFile);

  console.log(`配置：${config.configPath}`);
  console.log(`上游：${config.upstream}`);
  console.log(`凭据：${config.secretFile ? config.secretFile : config.credentialsFile}（密钥 ${secret.length} 字节）`);
  console.log(`Cookie：${cookieName(authority)}（authority: ${authority}）`);

  try {
    const res = await requestUpstream(config, {
      host: hostHeaderFromUpstream(authoritySource.href),
      cookie: `${minted.name}=${minted.value}`,
      accept: 'text/html,*/*'
    });
    if (res.status === 200) {
      console.log('上游：200，DSH 接受了网关代签的 Cookie');
      return;
    }
    console.log(`上游：HTTP ${res.status}`);
    if (res.status === 401) {
      console.log('DSH 没认这个 Cookie。确认网关读的凭据文件就是 DSH 进程实际用的 ~/.dsh（DSH_HOME）。');
    } else if (res.status === 403) {
      console.log('被 DSH 的 Host 栅栏拦了。确认 config.upstream 的 host:port 就是 DSH 监听的地址。');
    }
    process.exitCode = 1;
  } catch (err) {
    console.error(`[dsh-gateway] 连不上上游：${err.message}`);
    process.exitCode = 1;
  }
}

function dumpSecret(args) {
  let credentialsFile = DEFAULTS.credentialsFile;
  try {
    credentialsFile = loadConfig({ configPath: args.config ? path.resolve(args.config) : undefined }).credentialsFile;
  } catch {
    // 还没 init 也允许导出，用默认位置
  }

  let secret;
  try {
    secret = readDshSecret(credentialsFile);
  } catch (err) {
    console.error(`[dsh-gateway] ${err.message}`);
    process.exit(1);
  }

  const text = encode(secret);
  if (!args.out) {
    console.log(text);
    console.error('[dsh-gateway] 上面这串就是 DSH 会话签名密钥，只拷到自己的设备，别提交到仓库。');
    return;
  }

  const target = path.resolve(args.out);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${text}\n`, { mode: 0o600 });
  console.log(`[dsh-gateway] 已写入 ${target}`);
  console.log('[dsh-gateway] 拷到另一台机器后，把那边的 config.secretFile 指向它。');
}

function printUrl(args) {
  const config = loadConfig({ configPath: args.config ? path.resolve(args.config) : undefined });
  console.log(`http://${config.listen.host}:${config.listen.port}/`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const command = args._[0];
  if (command === 'init') return init(args);
  if (command === 'check') return check(args);
  if (command === 'dump-secret') return dumpSecret(args);
  if (command === 'url') return printUrl(args);
  usage();
}

main().catch((err) => {
  console.error(`[dsh-gateway] ${err.stack ?? err}`);
  process.exit(1);
});
