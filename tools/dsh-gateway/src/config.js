'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const TOOL_ROOT = path.resolve(__dirname, '..');
// 配置与运行密钥默认放在工作区的私有部署目录，不进任何 Git 仓库。
// 用环境变量 DSH_GATEWAY_CONFIG 或 --config 指向别处时，data/ 跟着配置文件走。
const DEFAULT_CONFIG = path.join(path.resolve(TOOL_ROOT, '..', '..', '..'), 'dsh-deploy', 'dsh-gateway', 'config.json');

const DEFAULTS = {
  listen: { host: '127.0.0.1', port: 8080 },
  upstream: 'http://127.0.0.1:3080',
  upstreamAuthority: '',
  credentialsFile: path.join(os.homedir(), '.dsh', '.credentials.yaml'),
  secretFile: '',
  username: '',
  passwordHash: '',
  sessionDays: 7,
  secureCookies: false,
  trustProxy: false
};

function expandHome(value) {
  if (value === '~') return os.homedir();
  if (value.startsWith('~/') || value.startsWith('~\\')) return path.join(os.homedir(), value.slice(2));
  return value;
}

function resolveConfig(raw, { configPath = DEFAULT_CONFIG } = {}) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('配置文件必须是 JSON 对象');
  }

  const listenInput = raw.listen ?? {};
  const listen = {
    host: String(listenInput.host ?? DEFAULTS.listen.host),
    port: Number(listenInput.port ?? DEFAULTS.listen.port)
  };
  if (!Number.isInteger(listen.port) || listen.port < 1 || listen.port > 65535) {
    throw new Error('config.listen.port 必须是 1–65535 的整数');
  }
  if (!listen.host) throw new Error('config.listen.host 不能为空');

  const upstream = String(raw.upstream ?? DEFAULTS.upstream);
  const upstreamUrl = new URL(upstream);
  if (upstreamUrl.protocol !== 'http:' && upstreamUrl.protocol !== 'https:') {
    throw new Error('config.upstream 只支持 http:// 或 https://');
  }
  if (upstreamUrl.pathname !== '/' || upstreamUrl.search || upstreamUrl.hash) {
    throw new Error('config.upstream 只能是源地址，不能带路径、查询或锚点');
  }

  const upstreamAuthority = String(raw.upstreamAuthority ?? DEFAULTS.upstreamAuthority);
  let upstreamAuthorityUrl = null;
  if (upstreamAuthority) {
    try {
      upstreamAuthorityUrl = new URL(upstreamAuthority);
    } catch {
      throw new Error('config.upstreamAuthority 必须是 http:// 或 https:// 的源地址');
    }
    if (upstreamAuthorityUrl.protocol !== 'http:' && upstreamAuthorityUrl.protocol !== 'https:') {
      throw new Error('config.upstreamAuthority 只支持 http:// 或 https://');
    }
    if (upstreamAuthorityUrl.pathname !== '/' || upstreamAuthorityUrl.search || upstreamAuthorityUrl.hash) {
      throw new Error('config.upstreamAuthority 只能是源地址，不能带路径、查询或锚点');
    }
  }

  const credentialsFile = path.resolve(
    path.dirname(configPath),
    expandHome(String(raw.credentialsFile ?? DEFAULTS.credentialsFile))
  );
  const secretFileInput = String(raw.secretFile ?? DEFAULTS.secretFile);
  const secretFile = secretFileInput
    ? path.resolve(path.dirname(configPath), expandHome(secretFileInput))
    : '';

  const username = String(raw.username ?? '');
  if (!username) throw new Error('config.username 不能为空；运行 node src/cli.js init 设置');

  const passwordHash = String(raw.passwordHash ?? '');
  if (!passwordHash.startsWith('scrypt$')) {
    throw new Error('config.passwordHash 未设置；运行 node src/cli.js init 设置');
  }

  const sessionDays = Number(raw.sessionDays ?? DEFAULTS.sessionDays);
  if (!Number.isFinite(sessionDays) || sessionDays < 1 || sessionDays > 90) {
    throw new Error('config.sessionDays 必须在 1–90 之间');
  }

  return {
    configPath,
    toolRoot: TOOL_ROOT,
    dataDir: path.join(path.dirname(configPath), 'data'),
    sessionKeyFile: path.join(path.dirname(configPath), 'data', 'session.key'),
    listen,
    upstream,
    upstreamUrl,
    upstreamAuthority,
    upstreamAuthorityUrl,
    credentialsFile,
    secretFile,
    username,
    passwordHash,
    sessionDays,
    secureCookies: Boolean(raw.secureCookies ?? DEFAULTS.secureCookies),
    trustProxy: Boolean(raw.trustProxy ?? DEFAULTS.trustProxy)
  };
}

function loadConfig({ configPath = process.env.DSH_GATEWAY_CONFIG || DEFAULT_CONFIG } = {}) {
  if (!fs.existsSync(configPath)) {
    throw new Error(`找不到配置文件 ${configPath}；先运行 node src/cli.js init`);
  }
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch (err) {
    throw new Error(`配置文件不是合法 JSON：${configPath}（${err.message}）`);
  }
  return resolveConfig(raw, { configPath });
}

module.exports = { DEFAULTS, DEFAULT_CONFIG, TOOL_ROOT, expandHome, resolveConfig, loadConfig };
