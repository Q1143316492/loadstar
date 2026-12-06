'use strict';

const { randomBytes, scryptSync, timingSafeEqual } = require('node:crypto');
const { encode, decode } = require('./base64url');

const N = 16384;
const R = 8;
const P = 1;
const KEY_BYTES = 32;

function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, KEY_BYTES, { N, r: R, p: P });
  return `scrypt$${N}$${R}$${P}$${encode(salt)}$${encode(hash)}`;
}

function verifyPassword(stored, password) {
  const parts = String(stored).split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;

  const n = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  const salt = decode(parts[4]);
  const expected = decode(parts[5]);
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(r) || !Number.isSafeInteger(p) || !salt || !expected) {
    return false;
  }

  let actual;
  try {
    actual = scryptSync(password, salt, expected.length, { N: n, r, p });
  } catch {
    return false;
  }
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

module.exports = { hashPassword, verifyPassword };
