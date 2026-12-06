'use strict';

const http = require('node:http');
const https = require('node:https');
const net = require('node:net');
const tls = require('node:tls');
const { URL } = require('node:url');

const { loadConfig } = require('./config');
const { readDshSecret, readSecretFile } = require('./credentials');
const { authorityFromUpstream, hostHeaderFromUpstream, mintDshCookie } = require('./dsh-cookie');
const { createSession, loadOrCreateSessionKey } = require('./session');
const { verifyPassword } = require('./auth');
const { renderLoginPage } = require('./login-page');

const LOGIN_PATH = '/login';
const LOGOUT_PATH = '/__gw/logout';
const SESSION_COOKIE = 'dshgw_session';
const MAX_LOGIN_BODY = 16 * 1024;
const MAX_FAILURES = 5;
const FAILURE_WINDOW_MS = 10 * 60 * 1000;
const BLOCK_MS = 10 * 60 * 1000;
const MAX_NEXT_LENGTH = 2048;

/**
 * 登录限流按来源 IP 计。经 nginx / frp 转发时，socket 上看到的是 127.0.0.1，
 * 所有访客会共用一份失败计数；config.trustProxy 打开后改用 X-Forwarded-For 的最后一段
 * （由最近的代理写入），必须是「前置代理会覆盖该头」的部署才可开启。
 */
function clientIp(req, trustProxy) {
  if (trustProxy) {
    const forwarded = String(req.headers['x-forwarded-for'] ?? '');
    const parts = forwarded.split(',').map((part) => part.trim()).filter(Boolean);
    if (parts.length > 0) return parts.at(-1);
  }
  return req.socket.remoteAddress ?? 'unknown';
}

const HOP_BY_HOP_REQUEST = new Set([
  'host',
  'origin',
  'cookie',
  'connection',
  'keep-alive',
  'proxy-connection',
  'upgrade'
]);
const HOP_BY_HOP_RESPONSE = new Set(['connection', 'keep-alive', 'proxy-connection', 'upgrade']);

function parseCookieHeader(header) {
  const cookies = new Map();
  for (const segment of String(header ?? '').split(';')) {
    const at = segment.indexOf('=');
    if (at === -1) continue;
    const name = segment.slice(0, at).trim();
    if (!name) continue;
    cookies.set(name, segment.slice(at + 1).trim());
  }
  return cookies;
}

function safeNext(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_NEXT_LENGTH) return '/';
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/';
  if (value === LOGIN_PATH || value.startsWith(`${LOGIN_PATH}?`) || value === LOGOUT_PATH) return '/';
  return value;
}

function wantsHtml(req) {
  return req.method === 'GET' && String(req.headers.accept ?? '').includes('text/html');
}

function sendHtml(res, status, html, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    ...extraHeaders
  });
  res.end(html);
}

function sendJson(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    'Cache-Control': 'no-store'
  });
  res.end(text);
}

function sendError(res, status) {
  if (res.destroyed || res.writableEnded) return;
  const text = status === 502
    ? '上游 DSH 没有响应。确认 DSH Web 正在运行，且 config.upstream 指对了地址。\n'
    : '网关内部错误。\n';
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(text);
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        const err = new Error('request body too large');
        err.code = 'BODY_TOO_LARGE';
        req.destroy();
        reject(err);
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function isDshAuthCookie(setCookie) {
  return String(setCookie).trimStart().toLowerCase().startsWith('dsh-auth-');
}

function isGatewayCookie(setCookie) {
  return String(setCookie).trimStart().toLowerCase().startsWith(`${SESSION_COOKIE}=`);
}

function createGateway(config, { logger = console } = {}) {
  const upstream = config.upstreamUrl;
  const authoritySource = config.upstreamAuthorityUrl ?? upstream;
  const upstreamAuthority = authorityFromUpstream(authoritySource.href);
  const upstreamHostHeader = hostHeaderFromUpstream(authoritySource.href);
  const upstreamPort = Number(upstream.port || (upstream.protocol === 'https:' ? 443 : 80));
  const secret = config.secretFile ? readSecretFile(config.secretFile) : readDshSecret(config.credentialsFile);
  const session = createSession(loadOrCreateSessionKey(config.sessionKeyFile), {
    days: config.sessionDays,
    secure: config.secureCookies
  });
  const upstreamModule = upstream.protocol === 'https:' ? https : http;
  const upstreamAgent = upstream.protocol === 'https:'
    ? new https.Agent({ keepAlive: true })
    : new http.Agent({ keepAlive: true });
  const failures = new Map();
  const sockets = new Set();
  const upgradeTargets = new Set();

  function authenticate(req) {
    const raw = parseCookieHeader(req.headers.cookie).get(SESSION_COOKIE);
    return raw === undefined ? null : session.verify(raw);
  }

  function isBlocked(ip) {
    const entry = failures.get(ip);
    if (!entry) return false;
    const now = Date.now();
    if (entry.blockedUntil && entry.blockedUntil > now) return true;
    if (now - entry.firstAt > FAILURE_WINDOW_MS) failures.delete(ip);
    return false;
  }

  function recordFailure(ip) {
    const now = Date.now();
    let entry = failures.get(ip);
    if (!entry || now - entry.firstAt > FAILURE_WINDOW_MS) entry = { count: 0, firstAt: now };
    entry.count += 1;
    if (entry.count >= MAX_FAILURES) entry.blockedUntil = now + BLOCK_MS;
    failures.set(ip, entry);
  }

  function handleLogin(req, res, url) {
    if (req.method === 'GET') {
      if (authenticate(req)) {
        res.writeHead(303, { Location: safeNext(url.searchParams.get('next')), 'Cache-Control': 'no-store' });
        return res.end();
      }
      return sendHtml(res, 200, renderLoginPage({ next: safeNext(url.searchParams.get('next')) }));
    }

    if (req.method !== 'POST') {
      res.writeHead(405, { Allow: 'GET, POST' });
      return res.end();
    }

    const ip = clientIp(req, config.trustProxy);
    if (isBlocked(ip)) {
      return sendHtml(res, 429, renderLoginPage({ error: '尝试次数过多，请稍后再试。' }));
    }

    readBody(req, MAX_LOGIN_BODY)
      .then((body) => {
        const form = new URLSearchParams(body);
        const usernameOk = form.get('username') === config.username;
        const passwordOk = verifyPassword(config.passwordHash, form.get('password') ?? '');
        if (!usernameOk || !passwordOk) {
          recordFailure(ip);
          return sendHtml(res, 401, renderLoginPage({
            next: safeNext(form.get('next')),
            error: '账号或密码不对。'
          }));
        }

        failures.delete(ip);
        const value = session.issue(config.username);
        res.writeHead(303, {
          Location: safeNext(form.get('next') ?? url.searchParams.get('next')),
          'Set-Cookie': session.cookieHeader(value),
          'Cache-Control': 'no-store'
        });
        res.end();
      })
      .catch((err) => {
        if (err.code === 'BODY_TOO_LARGE') return sendHtml(res, 413, renderLoginPage({ error: '提交内容过大。' }));
        sendError(res, 400);
      });
  }

  function handleLogout(req, res) {
    res.writeHead(303, {
      Location: LOGIN_PATH,
      'Set-Cookie': session.clearHeader(),
      'Cache-Control': 'no-store'
    });
    res.end();
  }

  function rejectUnauthenticated(req, res) {
    if (wantsHtml(req)) {
      const next = encodeURIComponent(safeNext(req.url));
      res.writeHead(302, { Location: `${LOGIN_PATH}?next=${next}`, 'Cache-Control': 'no-store' });
      return res.end();
    }
    sendJson(res, 401, { error: 'unauthorized', login: LOGIN_PATH });
  }

  function buildUpstreamCookie(header) {
    const kept = [];
    for (const segment of String(header ?? '').split(';')) {
      const at = segment.indexOf('=');
      if (at === -1) continue;
      const name = segment.slice(0, at).trim();
      if (!name || name === SESSION_COOKIE || name.startsWith('dsh-auth-')) continue;
      kept.push(segment.trim());
    }
    const minted = mintDshCookie({ secret, authority: upstreamAuthority });
    kept.push(`${minted.name}=${minted.value}`);
    return kept.join('; ');
  }

  function forwardHeaders(req) {
    const headers = {};
    for (const [name, value] of Object.entries(req.headers)) {
      if (value === undefined || HOP_BY_HOP_REQUEST.has(name)) continue;
      headers[name] = value;
    }
    headers.host = upstreamHostHeader;
    headers.cookie = buildUpstreamCookie(req.headers.cookie);
    return headers;
  }

  function rewriteLocation(location) {
    try {
      const url = new URL(location, config.upstream);
      if (url.origin === upstream.origin) return url.pathname + url.search + url.hash;
    } catch {
      // 不是合法 URL 就原样返回
    }
    return location;
  }

  function proxyHttp(req, res) {
    const proxyReq = upstreamModule.request({
      protocol: upstream.protocol,
      hostname: upstream.hostname,
      port: upstreamPort,
      method: req.method,
      path: req.url,
      agent: upstreamAgent,
      headers: forwardHeaders(req)
    }, (upstreamRes) => {
      const headers = {};
      for (const [name, value] of Object.entries(upstreamRes.headers)) {
        if (value === undefined || HOP_BY_HOP_RESPONSE.has(name)) continue;
        headers[name] = value;
      }

      if (Array.isArray(headers['set-cookie'])) {
        const kept = headers['set-cookie'].filter((cookie) => !isDshAuthCookie(cookie) && !isGatewayCookie(cookie));
        if (kept.length > 0) headers['set-cookie'] = kept;
        else delete headers['set-cookie'];
      }

      if (headers.location) headers.location = rewriteLocation(headers.location);

      res.writeHead(upstreamRes.statusCode ?? 502, upstreamRes.statusMessage, headers);
      upstreamRes.pipe(res);
    });

    proxyReq.on('error', (err) => {
      logger.warn?.(`[dsh-gateway] 上游请求失败：${err.message}`);
      if (!res.headersSent) sendError(res, 502);
      else res.destroy();
    });
    req.on('aborted', () => proxyReq.destroy());
    req.pipe(proxyReq);
  }

  function serializeUpgrade(req) {
    const lines = [`${req.method} ${req.url} HTTP/1.1`];
    for (let i = 0; i < req.rawHeaders.length; i += 2) {
      const name = req.rawHeaders[i];
      const lower = name.toLowerCase();
      if (lower === 'host' || lower === 'origin' || lower === 'cookie' || lower === 'proxy-connection') continue;
      lines.push(`${name}: ${req.rawHeaders[i + 1]}`);
    }
    lines.push(`Host: ${upstreamHostHeader}`);
    lines.push(`Cookie: ${buildUpstreamCookie(req.headers.cookie)}`);
    return lines.join('\r\n') + '\r\n\r\n';
  }

  function handleUpgrade(req, socket, head) {
    socket.on('error', () => {});
    if (!authenticate(req)) {
      socket.end('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
      return;
    }

    const target = upstream.protocol === 'https:'
      ? tls.connect({ host: upstream.hostname, port: upstreamPort, servername: upstream.hostname })
      : net.connect({ host: upstream.hostname, port: upstreamPort });

    target.setNoDelay(true);
    upgradeTargets.add(target);
    target.on('close', () => upgradeTargets.delete(target));
    target.on('error', () => socket.destroy());
    socket.on('error', () => target.destroy());
    target.on('close', () => socket.destroy());
    socket.on('close', () => target.destroy());

    target.on('connect', () => {
      target.write(serializeUpgrade(req));
      if (head && head.length > 0) target.write(head);
      target.pipe(socket);
      socket.pipe(target);
    });
  }

  const server = http.createServer((req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://gateway.invalid');
      if (url.pathname === LOGIN_PATH) return handleLogin(req, res, url);
      if (url.pathname === LOGOUT_PATH) return handleLogout(req, res);
      if (!authenticate(req)) return rejectUnauthenticated(req, res);
      return proxyHttp(req, res);
    } catch (err) {
      logger.error?.(`[dsh-gateway] ${err.stack ?? err}`);
      if (!res.headersSent) sendError(res, 500);
      else res.destroy();
    }
  });

  server.on('connection', (socket) => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
  });

  server.on('upgrade', (req, socket, head) => {
    try {
      handleUpgrade(req, socket, head);
    } catch (err) {
      logger.error?.(`[dsh-gateway] 升级失败：${err.stack ?? err}`);
      socket.destroy();
    }
  });

  server.on('clientError', (err, socket) => {
    if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
  });

  const sweeper = setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of failures) {
      if ((!entry.blockedUntil || entry.blockedUntil <= now) && now - entry.firstAt > FAILURE_WINDOW_MS) {
        failures.delete(ip);
      }
    }
  }, FAILURE_WINDOW_MS);
  sweeper.unref();

  return {
    server,
    authority: upstreamAuthority,
    listen(callback) {
      server.listen(config.listen.port, config.listen.host, callback);
      return server;
    },
    close() {
      clearInterval(sweeper);
      upstreamAgent.destroy();
      for (const target of upgradeTargets) target.destroy();
      for (const socket of sockets) socket.destroy();
      return new Promise((resolve) => {
        server.close(resolve);
        server.closeAllConnections?.();
      });
    }
  };
}

function main() {
  let config;
  try {
    config = loadConfig();
  } catch (err) {
    console.error(`[dsh-gateway] ${err.message}`);
    process.exit(1);
  }

  let gateway;
  try {
    gateway = createGateway(config);
  } catch (err) {
    console.error(`[dsh-gateway] 启动失败：${err.message}`);
    process.exit(1);
  }

  gateway.listen(() => {
    console.log(`[dsh-gateway] 监听 http://${config.listen.host}:${config.listen.port}`);
    console.log(`[dsh-gateway] 上游 ${config.upstream}（Cookie authority: ${gateway.authority}）`);
    console.log(`[dsh-gateway] 登录后即原版 DSH 界面；配置文件 ${config.configPath}`);
  });

  const shutdown = () => {
    gateway.close().then(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

if (require.main === module) main();

module.exports = { createGateway, safeNext, clientIp };
