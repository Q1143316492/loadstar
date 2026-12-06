'use strict';

// 冒烟测试：node test/smoke.test.js
// 用一个会独立校验 DSH Cookie 的假上游，证明网关的登录、代签、HTTP 与 WebSocket 转发都成立。

const assert = require('node:assert');
const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { createHash, createHmac, randomBytes } = require('node:crypto');

const { encode, decode } = require('../src/base64url');
const { parseDshSecret, readSecretFile } = require('../src/credentials');
const { authorityFromUpstream, cookieName, mintDshCookie } = require('../src/dsh-cookie');
const { createSession } = require('../src/session');
const { hashPassword, verifyPassword } = require('../src/auth');
const { resolveConfig } = require('../src/config');
const { createGateway, safeNext, clientIp } = require('../src/server');

const watchdog = setTimeout(() => {
  console.error('smoke: timeout');
  process.exit(2);
}, 20000);

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
}

function closeServer(server) {
  return new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections?.();
  });
}

// 用 node:http 而不是 fetch：fetch（undici）会拒绝若干「bad port」，随机端口命中的话测试会偶发失败。
function request(url, { method = 'GET', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    const req = http.request({
      hostname: target.hostname,
      port: target.port,
      path: target.pathname + target.search,
      method,
      headers,
      agent: false
    }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => resolve({
        status: res.statusCode,
        headers: res.headers,
        text: Buffer.concat(chunks).toString('utf8')
      }));
    });
    req.on('error', reject);
    if (body !== undefined) req.write(body);
    req.end();
  });
}

function parseCookies(header) {
  const cookies = new Map();
  for (const segment of String(header ?? '').split(';')) {
    const at = segment.indexOf('=');
    if (at === -1) continue;
    cookies.set(segment.slice(0, at).trim(), segment.slice(at + 1).trim());
  }
  return cookies;
}

function verifyDshCookie(header, authority, secret) {
  const value = parseCookies(header).get(cookieName(authority));
  if (!value) return null;
  const [version, body, signature] = value.split('.');
  if (version !== 'v1' || !body || !signature) return null;
  const expected = encode(createHmac('sha256', secret).update(body).digest());
  if (signature !== expected) return null;
  const payload = JSON.parse(decode(body).toString('utf8'));
  if (payload.version !== 1 || payload.authority !== authority) return null;
  if (payload.expiresAt <= Date.now() || payload.issuedAt > Date.now() + 1000) return null;
  return payload;
}

function wsAccept(key) {
  return createHash('sha1').update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64');
}

function openWebSocket(port, headers = {}) {
  return new Promise((resolve, reject) => {
    const socket = net.connect(port, '127.0.0.1');
    const key = randomBytes(16).toString('base64');
    const lines = [
      'GET /ws HTTP/1.1',
      `Host: 127.0.0.1:${port}`,
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Key: ${key}`,
      'Sec-WebSocket-Version: 13'
    ];
    for (const [name, value] of Object.entries(headers)) lines.push(`${name}: ${value}`);
    socket.write(`${lines.join('\r\n')}\r\n\r\n`);

    let buffer = Buffer.alloc(0);
    let handshakeDone = false;
    const waiters = [];

    function take() {
      if (buffer.length === 0) return null;
      const chunk = buffer;
      buffer = Buffer.alloc(0);
      return chunk.toString('utf8');
    }

    function flushWaiters() {
      while (waiters.length > 0 && buffer.length > 0) {
        waiters.shift()(take());
      }
    }

    function next() {
      return new Promise((nextResolve) => {
        const ready = take();
        if (ready !== null) return nextResolve(ready);
        waiters.push(nextResolve);
      });
    }

    const timer = setTimeout(() => {
      socket.destroy();
      reject(new Error('websocket handshake timeout'));
    }, 3000);

    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      if (!handshakeDone) {
        const end = buffer.indexOf('\r\n\r\n');
        if (end === -1) return;
        handshakeDone = true;
        clearTimeout(timer);
        const head = buffer.subarray(0, end).toString('utf8');
        buffer = buffer.subarray(end + 4);
        flushWaiters();
        resolve({ socket, head, next });
        return;
      }
      flushWaiters();
    });
    socket.on('error', reject);
  });
}

async function main() {
  // ---- 凭据解析 ----
  const secret = randomBytes(32);
  const yaml = [
    'version: 1',
    'records:',
    '  client-connection/browser-session:',
    '    kind: grant',
    '    payload:',
    '      version: 1',
    `      secret: ${encode(secret)}`,
    '  deepseek-account-platform/default:',
    '    kind: grant',
    '    payload:',
    '      token: not-this-one'
  ].join('\n');
  assert.ok(parseDshSecret(yaml).equals(secret), '解析 DSH 凭据文件');
  assert.throws(() => parseDshSecret('records:\n  other:\n    secret: abc\n'), /没有 client-connection/, '缺记录时报错');

  // ---- DSH Cookie ----
  const authority = '127.0.0.1:3099';
  const minted = mintDshCookie({ secret, authority });
  assert.equal(minted.name, cookieName(authority));
  assert.match(minted.value, /^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  assert.ok(verifyDshCookie(`${minted.name}=${minted.value}`, authority, secret), '签出的 Cookie 能按 DSH 的算法验过');
  assert.equal(authorityFromUpstream('http://127.0.0.1:3099'), '127.0.0.1:3099');
  assert.equal(authorityFromUpstream('https://dsh.example.com'), 'https://dsh.example.com');

  // ---- 网关会话 ----
  const session = createSession(randomBytes(32), { days: 1 });
  const sessionValue = session.issue('tester');
  assert.equal(session.verify(sessionValue).sub, 'tester');
  assert.equal(session.verify(`${sessionValue}x`), null, '篡改的会话 Cookie 不通过');
  assert.equal(session.verify(sessionValue, Date.now() + 2 * 86400000), null, '过期会话不通过');

  // ---- 密码 ----
  const stored = hashPassword('secret-pass');
  assert.ok(verifyPassword(stored, 'secret-pass'));
  assert.ok(!verifyPassword(stored, 'wrong'));
  assert.ok(!verifyPassword('garbage', 'secret-pass'));

  // ---- 跳转地址 ----
  assert.equal(safeNext('/foo'), '/foo');
  assert.equal(safeNext('//evil.example'), '/');
  assert.equal(safeNext('http://evil.example'), '/');
  assert.equal(safeNext('/login?next=%2F'), '/');
  assert.equal(safeNext('/a\\b'), '/');

  // ---- 来源 IP ----
  const fakeReq = (headers, remoteAddress) => ({ headers, socket: { remoteAddress } });
  assert.equal(clientIp(fakeReq({}, '10.0.0.2'), false), '10.0.0.2', '默认不信任转发头');
  assert.equal(clientIp(fakeReq({ 'x-forwarded-for': '1.2.3.4' }, '127.0.0.1'), true), '1.2.3.4');
  assert.equal(clientIp(fakeReq({ 'x-forwarded-for': '6.6.6.6, 1.2.3.4' }, '127.0.0.1'), true), '1.2.3.4', '取最近一跳写入的末段');
  assert.equal(clientIp(fakeReq({}, '127.0.0.1'), true), '127.0.0.1', '没有转发头时回落到 socket');
  console.log('unit: ok');

  // ---- 假上游：独立校验 Host / Cookie / Origin ----
  const seen = [];
  const mock = http.createServer((req, res) => {
    const cookies = parseCookies(req.headers.cookie);
    const expectedAuthority = `127.0.0.1:${mock.address().port}`;
    const payload = verifyDshCookie(req.headers.cookie, expectedAuthority, secret);
    seen.push({ url: req.url, host: req.headers.host, origin: req.headers.origin, hasGateway: cookies.has('dshgw_session') });

    if (req.headers.host !== expectedAuthority || !payload || req.headers.origin !== undefined || cookies.has('dshgw_session')) {
      res.writeHead(401, { 'Content-Type': 'text/plain' });
      return res.end('bad upstream request');
    }

    if (req.url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end('<!doctype html><div id="root">DSH-root</div>');
    }
    if (req.url === '/asset.js') {
      res.writeHead(200, { 'Content-Type': 'text/javascript' });
      return res.end('console.log("asset")');
    }
    if (req.url === '/redirect') {
      res.writeHead(303, { Location: `http://127.0.0.1:${mock.address().port}/` });
      return res.end();
    }
    if (req.url === '/set-cookie') {
      res.writeHead(200, {
        'Set-Cookie': ['dsh-auth-forged=1; Path=/', 'theme=dark; Path=/']
      });
      return res.end('ok');
    }
    res.writeHead(404);
    res.end('not found');
  });
  mock.on('upgrade', (req, socket) => {
    const expectedAuthority = `127.0.0.1:${mock.address().port}`;
    const payload = verifyDshCookie(req.headers.cookie, expectedAuthority, secret);
    if (!payload || req.headers.origin !== undefined) {
      socket.end('HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\n\r\n');
      return;
    }
    socket.write([
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Accept: ${wsAccept(req.headers['sec-websocket-key'])}`,
      '', ''
    ].join('\r\n'));
    socket.on('data', (chunk) => socket.write(chunk));
  });

  const mockPort = await listen(mock);
  const mockSockets = new Set();
  mock.on('connection', (socket) => {
    mockSockets.add(socket);
    socket.on('close', () => mockSockets.delete(socket));
  });

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-gateway-test-'));
  const credentialsFile = path.join(tempDir, 'credentials.yaml');
  fs.writeFileSync(credentialsFile, yaml);
  const configPath = path.join(tempDir, 'config.json');
  fs.writeFileSync(configPath, '{}');

  const config = resolveConfig({
    listen: { host: '127.0.0.1', port: 1 },
    upstream: `http://127.0.0.1:${mockPort}`,
    credentialsFile,
    username: 'tester',
    passwordHash: stored,
    sessionDays: 1
  }, { configPath });

  // 只含密钥的文件，以及可选的 authority 覆盖
  const secretOnlyFile = path.join(tempDir, 'session.secret');
  fs.writeFileSync(secretOnlyFile, `${encode(secret)}\n`);
  assert.ok(readSecretFile(secretOnlyFile).equals(secret), '读单独的密钥文件');
  assert.throws(() => readSecretFile(path.join(tempDir, 'missing.secret')), /读不到密钥文件/);

  const withAuthority = resolveConfig({
    listen: { host: '127.0.0.1', port: 1 },
    upstream: `http://127.0.0.1:${mockPort}`,
    upstreamAuthority: 'http://192.168.8.27:3080',
    credentialsFile,
    username: 'tester',
    passwordHash: stored
  }, { configPath });
  assert.equal(withAuthority.upstreamAuthorityUrl.host, '192.168.8.27:3080');
  assert.throws(() => resolveConfig({
    upstreamAuthority: 'http://192.168.8.27:3080/path',
    credentialsFile,
    username: 'tester',
    passwordHash: stored
  }, { configPath }), /不能带路径/);

  const gateway = createGateway(config, { logger: { warn() {}, error() {} } });
  const gatewayPort = await listen(gateway.server);
  const base = `http://127.0.0.1:${gatewayPort}`;
  console.log('servers: ok');

  try {
    // 未登录访问页面 → 登录页
    let res = await request(`${base}/`, { headers: { accept: 'text/html' } });
    assert.equal(res.status, 302);
    assert.match(res.headers.location, /^\/login\?next=/);
    assert.equal(res.text, '');

    res = await request(`${base}/login`);
    assert.equal(res.status, 200);
    assert.match(res.text, /name="password"/);

    // 错误密码
    res = await request(`${base}/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ username: 'tester', password: 'wrong', next: '/' }).toString()
    });
    assert.equal(res.status, 401);
    assert.match(res.text, /账号或密码不对/);
    assert.equal(res.headers['set-cookie'], undefined, '登录失败不发会话');

    // 正确密码
    res = await request(`${base}/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ username: 'tester', password: 'secret-pass', next: '/' }).toString()
    });
    assert.equal(res.status, 303);
    assert.equal(res.headers.location, '/');
    const setCookie = res.headers['set-cookie'][0];
    assert.match(setCookie, /^dshgw_session=/);
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Strict/);
    const sessionCookie = setCookie.split(';')[0];

    // 登录后拿原版页面（上游看到的 Host / Cookie 已被网关改写）
    res = await request(`${base}/`, { headers: { accept: 'text/html', cookie: sessionCookie } });
    assert.equal(res.status, 200);
    assert.match(res.text, /DSH-root/);

    // 静态资源：登录后 200，未登录不是 200
    res = await request(`${base}/asset.js`, { headers: { cookie: sessionCookie } });
    assert.equal(res.status, 200);
    assert.match(res.text, /console\.log/);

    res = await request(`${base}/asset.js`);
    assert.equal(res.status, 401);
    assert.equal(JSON.parse(res.text).error, 'unauthorized');

    // 上游的绝对跳转改回站内路径
    res = await request(`${base}/redirect`, { headers: { cookie: sessionCookie } });
    assert.equal(res.status, 303);
    assert.equal(res.headers.location, '/');

    // DSH 自己的 Set-Cookie 不给浏览器；其他 Cookie 保留
    res = await request(`${base}/set-cookie`, { headers: { cookie: sessionCookie } });
    assert.equal(res.status, 200);
    const upstreamSetCookie = (res.headers['set-cookie'] ?? []).join('\n');
    assert.ok(!upstreamSetCookie.includes('dsh-auth-forged'), '不转发 DSH 的会话 Cookie');
    assert.match(upstreamSetCookie, /theme=dark/);

    // 篡改会话
    res = await request(`${base}/`, {
      headers: { accept: 'text/html', cookie: `${sessionCookie}tampered` }
    });
    assert.equal(res.status, 302);
    assert.match(res.headers.location, /^\/login\?next=/);

    // WebSocket：带会话 → 101 且双向转发
    console.log('http: ok');
    const ws = await openWebSocket(gatewayPort, { Cookie: sessionCookie });
    assert.match(ws.head, /^HTTP\/1\.1 101 /);
    ws.socket.write('ping\n');
    assert.equal(await ws.next(), 'ping\n');
    ws.socket.destroy();

    // WebSocket：不带会话 → 401
    const denied = await openWebSocket(gatewayPort);
    assert.match(denied.head, /^HTTP\/1\.1 401 /);
    denied.socket.destroy();

    // 上游看到的请求都不带网关 Cookie，也不带 Origin
    assert.ok(seen.length > 0);
    for (const entry of seen) {
      assert.equal(entry.hasGateway, false, '网关 Cookie 不泄露给上游');
      assert.equal(entry.origin, undefined, 'Origin 被剥掉');
    }

    // 登出
    res = await request(`${base}/__gw/logout`, { headers: { cookie: sessionCookie } });
    assert.equal(res.status, 303);
    assert.match(res.headers['set-cookie'][0], /Max-Age=0/);

    console.log('smoke: ok');
  } finally {
    await gateway.close();
    for (const socket of mockSockets) socket.destroy();
    await closeServer(mock);
    fs.rmSync(tempDir, { recursive: true, force: true });
    clearTimeout(watchdog);
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
