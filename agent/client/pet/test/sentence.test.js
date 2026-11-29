// 切句规则的 JS 侧：跑与大脑共享的用例表。
const assert = require('node:assert');
const path = require('node:path');
const { splitSentences, foldCount, MAX_CHARS } = require(path.join(__dirname, '..', 'renderer', 'sentence.js'));

const CASES_PATH = path.join(__dirname, '..', '..', '..', 'server', 'pet-brain', 'tests', 'sentence-cases.json');
const cases = require(CASES_PATH).cases;

// ---- 与 Python 侧同一张表 ----
for (const c of cases) {
  assert.deepStrictEqual(splitSentences(c.text), c.expect, `用例「${c.name}」`);
}

// ---- 折叠计数：这是「展开（还有 N 句）」的依据 ----
assert.strictEqual(foldCount('第一句。第二句。第三句。', 3), 0, '正好三句不折叠');
assert.strictEqual(foldCount('第一句。第二句。第三句。第四句。', 3), 1);
assert.strictEqual(foldCount('第一句。第二句。第三句。第四句。第五句。', 3), 2);
assert.strictEqual(foldCount('', 3), 0);

// 这一段是第二轮巡检里发现的真实偏差：没有标点的长回答被大脑切成多段，
// 渲染页却数成 1 句，于是永远不折叠。
const longNoPunct = '字'.repeat(200);
assert.strictEqual(splitSentences(longNoPunct).length, Math.ceil(200 / MAX_CHARS), '200 字切 3 段');
assert.strictEqual(foldCount(longNoPunct, 3), 0, '正好三句时不折叠');

const longer = '字'.repeat(250);
assert.strictEqual(splitSentences(longer).length, Math.ceil(250 / MAX_CHARS), '250 字切 4 段');
assert.strictEqual(foldCount(longer, 3), 1, '四句时折叠一句——改前这里是 0');

console.log('sentence rules: ok');
