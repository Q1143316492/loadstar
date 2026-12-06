'use strict';

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}

function renderLoginPage({ next = '/', error = null } = {}) {
  const errorBlock = error ? `<p class="error" role="alert">${escapeHtml(error)}</p>` : '';
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="dark">
<title>登录 · DSH</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  html, body { height: 100%; }
  body {
    margin: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    background: #15161a;
    color: #e7e8ea;
    font: 15px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  }
  main { width: min(360px, 100%); }
  .brand { margin: 0 0 6px; font-size: 21px; font-weight: 600; letter-spacing: .01em; }
  .hint { margin: 0 0 28px; color: #8b8f98; font-size: 13px; }
  form { display: grid; gap: 14px; }
  label { display: grid; gap: 7px; font-size: 13px; color: #a9adb6; }
  input {
    width: 100%;
    padding: 11px 13px;
    border: 1px solid #33363d;
    border-radius: 9px;
    background: #1c1e23;
    color: #e7e8ea;
    font: inherit;
    outline: none;
  }
  input:focus { border-color: #5b8cff; box-shadow: 0 0 0 3px rgb(91 140 255 / .18); }
  button {
    margin-top: 6px;
    padding: 11px 13px;
    border: 0;
    border-radius: 9px;
    background: #4d7cfa;
    color: #fff;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }
  button:hover { background: #5d89fb; }
  button:active { background: #416fe8; }
  .error {
    margin: 0 0 18px;
    padding: 10px 12px;
    border: 1px solid rgb(255 107 107 / .35);
    border-radius: 9px;
    background: rgb(255 107 107 / .1);
    color: #ffb4b4;
    font-size: 13px;
  }
  .foot { margin: 26px 0 0; color: #646871; font-size: 12px; text-align: center; }
</style>
</head>
<body>
<main>
  <h1 class="brand">DeepSeek Harness</h1>
  <p class="hint">登录后进入原版界面</p>
  ${errorBlock}
  <form method="post" action="/login">
    <input type="hidden" name="next" value="${escapeHtml(next)}">
    <label>账号
      <input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required autofocus>
    </label>
    <label>密码
      <input name="password" type="password" autocomplete="current-password" required>
    </label>
    <button type="submit">登录</button>
  </form>
  <p class="foot">仅你本人可访问</p>
</main>
</body>
</html>`;
}

module.exports = { renderLoginPage, escapeHtml };
