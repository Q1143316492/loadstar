// 气泡模块的接口测试：不碰 DOM，用假时钟。
const assert = require('node:assert');
const path = require('node:path');
const { createBubble } = require(path.join(__dirname, '..', 'renderer', 'bubble.js'));

function harness(seconds) {
  const timers = [];
  let nextId = 1;
  const bubble = createBubble({
    getConfig: () => ({ autoHideSeconds: seconds }),
    schedule: (fn, ms) => {
      const id = nextId++;
      timers.push({ id, fn, ms, alive: true });
      return id;
    },
    cancel: (id) => {
      const t = timers.find((x) => x.id === id);
      if (t) t.alive = false;
    },
    onChange: () => { changes += 1; }
  });
  let changes = 0;
  return {
    bubble,
    timers,
    changes: () => changes,
    fire: (id) => {
      const t = timers.find((x) => x.id === id);
      if (t && t.alive) { t.alive = false; t.fn(); }
    },
    live: () => timers.filter((t) => t.alive)
  };
}

// ---- 轮次进行中：跟着轮次走，不单独计时 ----
for (const [type, payload] of [
  ['thinking', { text: '在想…' }],
  ['tool', { label: '在读 README.md' }],
  ['sentence', { text: '你在改桌宠，' }]
]) {
  const h = harness(10);
  assert.strictEqual(h.bubble.tell({ type, ...payload }), true);
  const v = h.bubble.view();
  assert.strictEqual(v.visible, true, `${type} 应当可见`);
  assert.strictEqual(v.timer, false, `${type} 不该起表`);
  assert.strictEqual(h.live().length, 0, `${type} 不该留下定时器`);
}
assert.strictEqual(harness(10).bubble.tell({ type: 'thinking', text: '在想…' }) && true, true);

// 样式：过程提示是 status
{
  const h = harness(10);
  h.bubble.tell({ type: 'thinking', text: '在想…' });
  assert.strictEqual(h.bubble.view().tone, 'status');
  h.bubble.tell({ type: 'tool', label: '在读 X' });
  assert.strictEqual(h.bubble.view().text, '在读 X');
  h.bubble.tell({ type: 'sentence', text: '一句话。' });
  assert.strictEqual(h.bubble.view().tone, 'normal');
}

// ---- 一句说完了：按配置的秒数收起 ----
{
  const h = harness(10);
  h.bubble.tell({ type: 'finished', text: '说完了。' });
  const v = h.bubble.view();
  assert.strictEqual(v.visible, true);
  assert.strictEqual(v.timer, true);
  assert.strictEqual(h.live()[0].ms, 10000);
}
{
  const h = harness(30);
  h.bubble.tell({ type: 'finished', text: '说完了。' });
  assert.strictEqual(h.live()[0].ms, 30000);
}

// ---- 到点自动收起，并通知调用方重绘 ----
{
  const h = harness(5);
  h.bubble.tell({ type: 'finished', text: '留着。' });
  const before = h.changes();
  h.fire(h.live()[0].id);
  assert.strictEqual(h.bubble.view().visible, false);
  assert.strictEqual(h.bubble.view().timer, false);
  assert.ok(h.changes() > before, '到期后应当通知重绘');
}

// ---- 0 表示不自动收 ----
{
  const h = harness(0);
  h.bubble.tell({ type: 'finished', text: '留着。' });
  assert.strictEqual(h.bubble.view().visible, true);
  assert.strictEqual(h.live().length, 0);
}

// ---- 新事件替换旧事件时，旧定时器要取消 ----
{
  const h = harness(10);
  h.bubble.tell({ type: 'finished', text: '第一句。' });
  h.bubble.tell({ type: 'thinking', text: '在想…' });
  assert.strictEqual(h.live().length, 0, '旧定时器应当被取消');
  assert.strictEqual(h.bubble.view().timer, false);
}
{
  const h = harness(10);
  h.bubble.tell({ type: 'finished', text: '第一句。' });
  h.bubble.tell({ type: 'external', text: '连续 25 次读未写' });
  assert.strictEqual(h.live().length, 1, '只剩新定时器');
}

// ---- 外部状态与出错：过程样式 + 计时 ----
{
  const h = harness(5);
  h.bubble.tell({ type: 'external', text: '连续 25 次读未写' });
  assert.deepStrictEqual(h.bubble.view().tone, 'status');
  assert.strictEqual(h.live()[0].ms, 5000);
}
{
  const h = harness(5);
  h.bubble.tell({ type: 'error', text: '大脑出错了' });
  assert.strictEqual(h.bubble.view().tone, 'normal');
  assert.strictEqual(h.live()[0].ms, 5000);
}

// ---- 收起 ----
{
  const h = harness(10);
  h.bubble.tell({ type: 'finished', text: '一句话。' });
  assert.strictEqual(h.bubble.dismiss(), true);
  assert.strictEqual(h.bubble.view().visible, false);
  assert.strictEqual(h.live().length, 0);
  assert.strictEqual(h.bubble.dismiss(), false, '已经空了就不再通知');
}

// ---- 没有可说的 ----
{
  const h = harness(10);
  assert.strictEqual(h.bubble.tell({ type: 'finished', text: '   ' }), false);
  assert.strictEqual(h.bubble.tell({ type: 'nonsense', text: 'x' }), false);
  assert.strictEqual(h.bubble.tell(null), false);
  assert.strictEqual(h.bubble.tell({ type: 'finished' }), false);
  assert.strictEqual(h.bubble.view().visible, false);
}

// ---- 坏配置：不自动收，而不是算出一个荒唐的时间 ----
for (const bad of [-5, 'abc', undefined, null]) {
  const h = harness(bad);
  h.bubble.tell({ type: 'finished', text: 'x' });
  assert.strictEqual(h.live().length, 0, `配置 ${bad} 不该起表`);
  assert.strictEqual(h.bubble.view().visible, true);
}

// ---- onChange 只在真的变了时触发 ----
{
  const h = harness(10);
  h.bubble.tell({ type: 'thinking', text: '在想…' });
  const once = h.changes();
  h.bubble.tell({ type: 'thinking', text: '在想…' });
  assert.strictEqual(h.changes(), once, '同样的内容不该重复通知');
}

console.log('bubble rules: ok');
