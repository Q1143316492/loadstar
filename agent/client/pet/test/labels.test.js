// 显示文字规则的测试：会话名、状态文字、路径缩写。不碰 DOM。
const assert = require('node:assert');
const path = require('node:path');
const { sessionLabel, statusText, shortPath } = require(path.join(__dirname, '..', 'renderer', 'labels.js'));

// ---- 会话名 ----
assert.strictEqual(sessionLabel({ title: '整理桌宠提示' }), '整理桌宠提示');
assert.strictEqual(sessionLabel({ title: null, cwd: 'D:/proj/lodestar', session: 'abcdef1234567' }), 'lodestar · abcdef12');
assert.strictEqual(sessionLabel({ title: null, cwd: 'D:\\proj\\other', session: '1234567890' }), 'other · 12345678');
assert.strictEqual(sessionLabel({ cwd: '', session: 'xyz987654321' }), 'xyz98765', '没有目录就只留 id');
assert.strictEqual(sessionLabel({}), '');

// ---- 状态文字 ----
const working = {
  detail: { state: 'working', tool: 'Read', reads: 3, consecutiveLimit: 25 },
  sessions: 1,
  alerts: 0
};
assert.strictEqual(statusText(working), 'Read · 3/25');
assert.strictEqual(statusText({ ...working, sessions: 3 }), 'Read · 3/25 · 3 会话');
assert.strictEqual(
  statusText({ detail: { state: 'working', tool: null, reads: 0, consecutiveLimit: 25 }, sessions: 1, alerts: 0 }),
  '0/25',
  '没有工具名时只报计数'
);

const alert = { detail: { state: 'alert', reads: 25 }, sessions: 1, alerts: 1 };
assert.strictEqual(statusText(alert), '连续 25 次读未写');
assert.strictEqual(
  statusText({ detail: { state: 'alert', reads: 25 }, sessions: 3, alerts: 2 }),
  '连续 25 次读未写 · 另 1 个预警 · 共 3 会话'
);
assert.strictEqual(statusText({ detail: { state: 'idle' }, sessions: 0, alerts: 0 }), '');
assert.strictEqual(statusText({ detail: null }), '');
assert.strictEqual(statusText(null), '');

// ---- 路径缩写 ----
assert.strictEqual(shortPath('D:/Workspace/lodestar'), '…/Workspace/lodestar');
assert.strictEqual(shortPath('D:\\Workspace\\lodestar'), '…/Workspace/lodestar');
assert.strictEqual(shortPath('proj'), 'proj');
assert.strictEqual(shortPath('a/b'), 'a/b');
assert.strictEqual(shortPath(''), '');

console.log('labels: ok');
