// 显示用的文字规则：会话怎么叫、状态怎么念、路径怎么缩。
//
// 这三个函数原来住在 renderer.js 里。它们不碰 DOM，却因为和 26 处
// getElementById 同处一个文件，连 require 都做不到——测试面是整个页面。
// 搬出来之后可以单独测，渲染页只负责把它们的结果写到元素上。
//
// 同时是浏览器脚本（挂 window.Labels）与 Node 模块（require）。
(function (exports) {
  'use strict';

  /**
   * 会话的显示名：优先 Claude Code 生成的标题；读不到时退回
   * 「目录名 · 会话 id 前 8 位」，让同一仓库里的多个会话分得开。
   */
  function sessionLabel(session) {
    const n = session || {};
    if (n.title) return n.title;
    const parts = String(n.cwd || '').split(/[\\/]/).filter(Boolean);
    const dir = parts[parts.length - 1];
    const short = String(n.session || '').slice(0, 8);
    return dir ? `${dir} · ${short}` : short;
  }

  /**
   * 窗口收起时气泡与卡片页眉上的状态文字。
   * @param {{detail: object|null, sessions: number, alerts: number}} view
   * @returns {string} 没有可说的状态时返回空串
   */
  function statusText(view) {
    const d = view && view.detail;
    if (!d || !d.state) return '';
    const others = Math.max(0, (view.sessions || 0) - 1);
    if (d.state === 'alert') {
      const parts = [`连续 ${d.reads} 次读未写`];
      if (view.alerts > 1) parts.push(`另 ${view.alerts - 1} 个预警`);
      if (others > 0) parts.push(`共 ${view.sessions} 会话`);
      return parts.join(' · ');
    }
    if (d.state === 'working') {
      const head = d.tool ? `${d.tool} · ${d.reads}/${d.consecutiveLimit}` : `${d.reads}/${d.consecutiveLimit}`;
      return others > 0 ? `${head} · ${view.sessions} 会话` : head;
    }
    return '';
  }

  /**
   * 卡片页眉里的工作区路径：只留末两级，完整路径放 title。
   */
  function shortPath(p) {
    const parts = String(p || '').replace(/\\/g, '/').split('/').filter(Boolean);
    if (parts.length <= 2) return parts.join('/');
    return `…/${parts.slice(-2).join('/')}`;
  }

  exports.sessionLabel = sessionLabel;
  exports.statusText = statusText;
  exports.shortPath = shortPath;
})(typeof module !== 'undefined' && module.exports ? module.exports : (window.Labels = {}));
