// 气泡规则的纯逻辑：事件 + 配置 → 下一个气泡状态。不碰 DOM，不起 Electron。
const assert = require('node:assert');
const path = require('node:path');
const { bubbleFor } = require(path.join(__dirname, '..', 'renderer', 'bubble.js'));

const cfg = (seconds) => ({ autoHideSeconds: seconds });

// ---- 轮次进行中：跟着轮次走，不单独计时 ----
for (const event of [{ type: 'thinking', text: '在想…' }, { type: 'tool', label: '在读 README.md' }, { type: 'sentence', text: '你在改桌宠，' }]) {
  const out = bubbleFor(event, cfg(10));
  assert.ok(out, `${event.type} 应当有气泡`);
  assert.strictEqual(out.expiresInMs, null, `${event.type} 不应计时`);
}
assert.strictEqual(bubbleFor({ type: 'thinking', text: '在想…' }, cfg(10)).tone, 'status');
assert.strictEqual(bubbleFor({ type: 'tool', label: '在读 X' }, cfg(10)).text, '在读 X');
assert.strictEqual(bubbleFor({ type: 'sentence', text: '一句话。' }, cfg(10)).tone, 'normal');

// ---- 一句说完了：按配置的秒数收起 ----
assert.deepStrictEqual(bubbleFor({ type: 'finished', text: '说完了。' }, cfg(10)), {
  text: '说完了。',
  tone: 'normal',
  expiresInMs: 10000
});
assert.strictEqual(bubbleFor({ type: 'finished', text: '说完了。' }, cfg(30)).expiresInMs, 30000);

// ---- 0 表示不自动收 ----
assert.strictEqual(bubbleFor({ type: 'finished', text: '留着。' }, cfg(0)).expiresInMs, null);
assert.strictEqual(bubbleFor({ type: 'external', text: '连续 25 次读未写' }, cfg(0)).expiresInMs, null);

// ---- 外部状态（Claude Code）与出错：过程样式 + 计时 ----
assert.deepStrictEqual(bubbleFor({ type: 'external', text: '连续 25 次读未写' }, cfg(5)), {
  text: '连续 25 次读未写',
  tone: 'status',
  expiresInMs: 5000
});
assert.strictEqual(bubbleFor({ type: 'error', text: '大脑出错了' }, cfg(5)).expiresInMs, 5000);
assert.strictEqual(bubbleFor({ type: 'error', text: '大脑出错了' }, cfg(5)).tone, 'normal');

// ---- 没有可说的 ----
assert.strictEqual(bubbleFor({ type: 'finished', text: '   ' }, cfg(10)), null, '空文本不出气泡');
assert.strictEqual(bubbleFor({ type: 'nonsense', text: 'x' }, cfg(10)), null, '未知事件不出气泡');
assert.strictEqual(bubbleFor(null, cfg(10)), null);
assert.strictEqual(bubbleFor({ type: 'finished' }, cfg(10)), null);

// ---- 坏配置：不自动收，而不是算出一个荒唐的时间 ----
assert.strictEqual(bubbleFor({ type: 'finished', text: 'x' }, cfg(-5)).expiresInMs, null);
assert.strictEqual(bubbleFor({ type: 'finished', text: 'x' }, cfg('abc')).expiresInMs, null);
assert.strictEqual(bubbleFor({ type: 'finished', text: 'x' }, undefined).expiresInMs, null);

console.log('bubble rules: ok');
