'use strict';

const fs = require('node:fs');
const { decode } = require('./base64url');

const RECORD_KEY = 'client-connection/browser-session';
const SECRET_BYTES = 32;

function stripQuotes(value) {
  if (value.length >= 2 && (value[0] === '"' || value[0] === "'") && value.at(-1) === value[0]) {
    return value.slice(1, -1);
  }
  return value;
}

/**
 * 从 DSH 的 .credentials.yaml 里取出浏览器会话的签名密钥。
 * 只认 client-connection/browser-session 这一条记录下的 secret 字段；
 * 该文件由 DSH 自己维护，字段层级固定，因此按缩进做最小解析，不引入 YAML 依赖。
 */
function parseDshSecret(text) {
  const lines = String(text).split(/\r?\n/);
  let recordIndent = -1;

  for (const line of lines) {
    const match = /^(\s*)(?:"([^"]+)"|'([^']+)'|([^:#][^:]*?)):\s*(.*)$/.exec(line);
    if (!match) continue;

    const indent = match[1].length;
    const key = (match[2] ?? match[3] ?? match[4] ?? '').trim();

    if (recordIndent >= 0) {
      if (indent <= recordIndent) {
        recordIndent = -1;
        continue;
      }
      if (key !== 'secret') continue;
      const secret = decode(stripQuotes(match[5].trim()));
      if (secret === undefined || secret.length !== SECRET_BYTES) {
        throw new Error(`${RECORD_KEY} 的 secret 不是 ${SECRET_BYTES} 字节的 base64url`);
      }
      return secret;
    }

    if (key === RECORD_KEY) recordIndent = indent;
  }

  throw new Error(`凭据文件里没有 ${RECORD_KEY} 的 secret；先启动一次 DSH Web（桌面端或 dsh web）让它生成`);
}

function readDshSecret(file) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (err) {
    throw new Error(`读不到凭据文件 ${file}：${err.code === 'ENOENT' ? '文件不存在' : err.message}`);
  }
  return parseDshSecret(text);
}

/** 只含签名密钥的单个文件（由 cli.js dump-secret 生成），用于网关不与 DSH 同机的部署。 */
function readSecretFile(file) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (err) {
    throw new Error(`读不到密钥文件 ${file}：${err.code === 'ENOENT' ? '文件不存在' : err.message}`);
  }
  const secret = decode(text.trim());
  if (secret === undefined || secret.length !== SECRET_BYTES) {
    throw new Error(`密钥文件 ${file} 不是 ${SECRET_BYTES} 字节的 base64url`);
  }
  return secret;
}

module.exports = { parseDshSecret, readDshSecret, readSecretFile };
