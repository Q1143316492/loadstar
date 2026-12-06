'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHmac, randomBytes, timingSafeEqual } = require('node:crypto');
const { encode, decode } = require('./base64url');

const COOKIE_NAME = 'dshgw_session';
const DAY_MS = 24 * 60 * 60 * 1000;
const VERSION = 1;

function signBody(secret, body) {
  return encode(createHmac('sha256', secret).update(body).digest());
}

function createSession(secret, { days = 7, secure = false } = {}) {
  const maxAgeMs = days * DAY_MS;

  function issue(username, now = Date.now()) {
    const payload = { v: VERSION, sub: username, iat: now, exp: now + maxAgeMs };
    const body = encode(Buffer.from(JSON.stringify(payload), 'utf8'));
    return `v1.${body}.${signBody(secret, body)}`;
  }

  function verify(value, now = Date.now()) {
    const parts = String(value).split('.');
    if (parts.length !== 3 || parts[0] !== `v${VERSION}`) return null;
    const [, body, signature] = parts;
    const expected = Buffer.from(signBody(secret, body));
    const actual = Buffer.from(signature);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

    const bytes = decode(body);
    if (bytes === undefined) return null;
    let payload;
    try {
      payload = JSON.parse(bytes.toString('utf8'));
    } catch {
      return null;
    }
    if (!payload || payload.v !== VERSION || typeof payload.sub !== 'string') return null;
    if (!Number.isSafeInteger(payload.exp) || payload.exp <= now) return null;
    return payload;
  }

  function cookieHeader(value) {
    const attributes = [
      `${COOKIE_NAME}=${value}`,
      `Max-Age=${Math.floor(maxAgeMs / 1000)}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Strict'
    ];
    if (secure) attributes.push('Secure');
    return attributes.join('; ');
  }

  function clearHeader() {
    return `${COOKIE_NAME}=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict`;
  }

  return { cookieName: COOKIE_NAME, maxAgeMs, issue, verify, cookieHeader, clearHeader };
}

function loadOrCreateSessionKey(file) {
  try {
    const raw = fs.readFileSync(file, 'utf8').trim();
    const key = decode(raw);
    if (key === undefined || key.length < 32) {
      throw new Error(`会话密钥文件 ${file} 格式不对；删掉它让网关重新生成`);
    }
    return key;
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }

  const key = randomBytes(32);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, encode(key), { mode: 0o600 });
  return key;
}

module.exports = { COOKIE_NAME, createSession, loadOrCreateSessionKey };
