'use strict';

const { createHash, createHmac } = require('node:crypto');
const { encode } = require('./base64url');

const COOKIE_PREFIX = 'dsh-auth-';
// DSH 只要求 Cookie 的 expiresAt - issuedAt 不超过它自己的上限（默认 30 天）。
// 网关每个请求都重签一次，所以取短有效期；issuedAt 前移一分钟，容忍两台机器的时钟差。
const MAX_AGE_MS = 60 * 60 * 1000;
const CLOCK_SKEW_MS = 60 * 1000;

function authorityFromUpstream(upstream) {
  const url = new URL(upstream);
  return url.protocol === 'https:' ? url.origin : url.host;
}

function hostHeaderFromUpstream(upstream) {
  return new URL(upstream).host;
}

function cookieName(authority) {
  return COOKIE_PREFIX + encode(createHash('sha256').update(authority).digest());
}

/**
 * 按 DSH 的格式签一个浏览器会话 Cookie：
 *   v1.<base64url(JSON payload)>.<base64url(HMAC-SHA256(secret, body))>
 * payload 的 authority 必须与 DSH 请求实际看到的 Host（HTTP）或 Origin（HTTPS）一致。
 */
function mintDshCookie({ secret, authority, now = Date.now(), maxAgeMs = MAX_AGE_MS }) {
  const issuedAt = now - CLOCK_SKEW_MS;
  const expiresAt = issuedAt + maxAgeMs;
  const payload = { version: 1, authority, issuedAt, expiresAt };
  const body = encode(Buffer.from(JSON.stringify(payload), 'utf8'));
  const value = `v1.${body}.${encode(createHmac('sha256', secret).update(body).digest())}`;
  return { name: cookieName(authority), value, payload };
}

module.exports = {
  COOKIE_PREFIX,
  authorityFromUpstream,
  hostHeaderFromUpstream,
  cookieName,
  mintDshCookie
};
