// 切句：一段话怎么算「一句」。大脑按它切流式输出，渲染页按它数句折叠。
//
// 规则只在这里写一遍。两端各有一份实现（Python 在大脑里流式切，JS 在这里
// 给渲染页数句），但它们跑同一张用例表 agent/server/pet-brain/tests/sentence-cases.json，
// 任何一边改了规则，另一边的测试会先红。
//
// 句号 `.` 故意不算句末：它会撞上小数、版本号、e.g.，而桌宠回答以中文为主。
// 中文句号 `。` 与换行足够断句。
//
// 同时是浏览器脚本（挂 window.SentenceRules）与 Node 模块（require）。
(function (exports) {
  'use strict';

  // 句末标点。换行也算一句结束——模型偶尔用换行代替断句。
  const ENDERS = new Set(['。', '！', '？', '；', '!', '?', ';', '\n']);

  // 没有标点的长句到这么长就强制切断，免得一句话在气泡里躺半天。
  const MAX_CHARS = 80;

  // 宠物说人话：去掉行内代码与加粗标记。
  function plain(text) {
    return String(text == null ? '' : text).replace(/`/g, '').replace(/\*\*/g, '');
  }

  // 从位置 0 开始的下一个切点；0 表示还凑不出一句。
  function nextCut(buf) {
    for (let i = 0; i < buf.length; i += 1) {
      if (ENDERS.has(buf[i])) return i + 1;
    }
    return buf.length >= MAX_CHARS ? MAX_CHARS : 0;
  }

  /**
   * 把一段完整文本切成句子。与大脑逐段灌入的结果一致。
   * @returns {string[]} 非空句子，已去掉首尾空白与 markdown 标记
   */
  function splitSentences(text) {
    let buf = plain(text);
    const out = [];
    for (;;) {
      const cut = nextCut(buf);
      if (cut <= 0) break;
      const sentence = buf.slice(0, cut).trim();
      buf = buf.slice(cut);
      if (sentence) out.push(sentence);
    }
    const rest = buf.trim();
    if (rest) out.push(rest);
    return out;
  }

  /**
   * 卡片里显示几句之后折叠：超过 limit 句时返回还剩几句，否则 0。
   * 与 splitSentences 用同一套规则——这是「展开（还有 N 句）」不再出错的地方。
   */
  function foldCount(text, limit) {
    const total = splitSentences(text).length;
    return total > limit ? total - limit : 0;
  }

  exports.ENDERS = ENDERS;
  exports.MAX_CHARS = MAX_CHARS;
  exports.splitSentences = splitSentences;
  exports.foldCount = foldCount;
})(typeof module !== 'undefined' && module.exports ? module.exports : (window.SentenceRules = {}));
