// 气泡的规则：什么事件让气泡说什么、用什么样式、挂多久。
//
// 这个模块只做一件事：事件 + 配置 → 下一个气泡状态。它不碰 DOM，也不碰
// 计时器——调用方拿到 expiresInMs 自己起表。这样规则可以脱开 Electron
// 测试，而「什么时候收」只有一处答案。
//
// 同时是浏览器脚本（挂 window.BubbleRules）与 Node 模块（require）。
(function (exports) {
  'use strict';

  // 轮次进行中的过程提示：跟着轮次走，等下一个事件替换它，不单独计时。
  const STICKY_EVENTS = new Set(['thinking', 'tool', 'sentence']);

  // 一句说完了、外部的状态变化、出错：出现后按配置的秒数收起。
  const TIMED_EVENTS = new Set(['finished', 'external', 'error']);

  function toneOf(type) {
    return type === 'thinking' || type === 'tool' || type === 'external' ? 'status' : 'normal';
  }

  function textOf(event) {
    if (!event || typeof event !== 'object') return '';
    if (typeof event.text === 'string') return event.text.trim();
    if (typeof event.label === 'string') return event.label.trim();
    return '';
  }

  /**
   * 气泡的下一站。
   * @param {{type: string, text?: string, label?: string}} event
   * @param {{autoHideSeconds?: number}} config  0 表示不自动收
   * @returns {{text: string, tone: 'status'|'normal', expiresInMs: number|null} | null}
   *          null 表示没有气泡可说（空文本、未知事件）。
   */
  function bubbleFor(event, config) {
    const type = event && event.type;
    if (!STICKY_EVENTS.has(type) && !TIMED_EVENTS.has(type)) return null;

    const text = textOf(event);
    if (!text) return null;

    const seconds = Number(config && config.autoHideSeconds);
    const timed = TIMED_EVENTS.has(type);
    let expiresInMs = null;
    if (timed && Number.isFinite(seconds) && seconds > 0) {
      expiresInMs = seconds * 1000;
    }

    return { text, tone: toneOf(type), expiresInMs };
  }

  exports.bubbleFor = bubbleFor;
})(typeof module !== 'undefined' && module.exports ? module.exports : (window.BubbleRules = {}));
