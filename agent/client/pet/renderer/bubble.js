// 气泡：什么事件让它说什么、用哪套样式、什么时候收。
//
// 上一版只回答了「下一站是什么」（bubbleFor），计时器留在调用方——判定搬走
// 了，生命周期没搬。这一版把两者都收进来：对外只有三个动作——告知事件、
// 收起、问它现在该画什么。调用方不再自己清表、起表。
//
// 时钟与定时器从外面注入：测试用假时钟，生产用 setTimeout。模块不碰 DOM，
// 也不假定自己在浏览器里。
//
// 同时是浏览器脚本（挂 window.BubbleRules）与 Node 模块（require）。
(function (exports) {
  'use strict';

  // 轮次进行中的过程提示：跟着轮次走，等下一个事件替换它，不单独计时。
  const STICKY = new Set(['thinking', 'tool', 'sentence']);

  // 一句说完了、外部状态变化、出错：出现后按配置的秒数收起。
  const TIMED = new Set(['finished', 'external', 'error']);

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
   * 造一个气泡。状态归它，画由调用方负责；每次状态真的变了，它调一次 onChange。
   *
   * @param {object} deps
   * @param {() => {autoHideSeconds?: number}} deps.getConfig  每次给带定时的事件时现读
   * @param {(fn: Function, ms: number) => any} deps.schedule  起一个定时器，返回句柄
   * @param {(handle: any) => void} deps.cancel                取消定时器
   * @param {() => void} [deps.onChange]                       状态变了之后回调（含到期收起）
   */
  function createBubble({ getConfig, schedule, cancel, onChange }) {
    let text = '';
    let tone = 'normal';
    let handle = null;

    function notify() {
      if (typeof onChange === 'function') onChange();
    }

    function stopTimer() {
      if (handle !== null) {
        cancel(handle);
        handle = null;
      }
    }

    function clear() {
      stopTimer();
      text = '';
      tone = 'normal';
    }

    /** 告知一件事。返回 true 表示状态变了（onChange 已同步调用过）。 */
    function tell(event) {
      const type = event && event.type;
      if (!STICKY.has(type) && !TIMED.has(type)) return false;

      const next = textOf(event);
      stopTimer();

      if (!next) {
        if (!text) return false;
        clear();
        notify();
        return true;
      }

      const changed = text !== next || tone !== toneOf(type);
      text = next;
      tone = toneOf(type);

      if (TIMED.has(type)) {
        const seconds = Number(getConfig().autoHideSeconds);
        if (Number.isFinite(seconds) && seconds > 0) {
          handle = schedule(() => {
            handle = null;
            clear();
            notify();
          }, seconds * 1000);
        }
      }

      if (changed) notify();
      return changed;
    }

    /** 收起。用于点空白处、打开对话卡、清空对话。 */
    function dismiss() {
      if (!text) return false;
      clear();
      notify();
      return true;
    }

    /** 现在该画什么。调用方只读，不改。 */
    function view() {
      return { visible: text !== '', text, tone, timer: handle !== null };
    }

    return { tell, dismiss, view };
  }

  exports.createBubble = createBubble;
})(typeof module !== 'undefined' && module.exports ? module.exports : (window.BubbleRules = {}));
