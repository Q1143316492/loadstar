// 宠物与大脑进程之间的客户端：拉起、健康轮询、一条 POST 一条 SSE 流。
// 主进程专用；渲染页只通过 IPC 拿到归一化后的事件。
const { spawn } = require('node:child_process');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');

const HEALTH_EVERY_MS = 5000;
const HEALTH_FAILS_TO_OFFLINE = 2;
const READY_TIMEOUT_MS = 15000;

class BrainClient extends EventEmitter {
  constructor({ getConfig, logDir }) {
    super();
    this._getConfig = getConfig;
    this._logDir = logDir;
    this._child = null;
    this._healthTimer = null;
    this._healthFails = 0;
    this._state = 'starting'; // starting | online | offline | no-key
    this._reason = '';
    this._turn = null; // AbortController
    this._readyHook = null;
  }

  get port() {
    return this._getConfig().brain.port;
  }

  status() {
    return { state: this._state, reason: this._reason, port: this.port, workspace: this.workspace() };
  }

  // 大脑看哪个目录：配置优先，否则仓库根。
  workspace() {
    return this._getConfig().brain.workspace || path.resolve(this.brainDir(), '..', '..', '..');
  }

  _setState(state, reason = '') {
    if (this._state === state && this._reason === reason) return;
    this._state = state;
    this._reason = reason;
    this.emit('status', this.status());
  }

  pythonPath() {
    const configured = this._getConfig().brain.python;
    if (configured) return configured;
    // 默认用 wo-agent 的 venv：包已 editable 装好，import 得到。
    const root = this._getConfig().brain.brainDir
      ? path.resolve(this._getConfig().brain.brainDir)
      : path.resolve(__dirname, '..', '..', 'server', 'pet-brain');
    const venv = path.resolve(__dirname, '..', '..', 'server', 'wo-agent', '.venv', 'Scripts',
      process.platform === 'win32' ? 'python.exe' : 'python');
    return fs.existsSync(venv) ? venv : 'python';
  }

  brainDir() {
    const configured = this._getConfig().brain.brainDir;
    return configured
      ? path.resolve(configured)
      : path.resolve(__dirname, '..', '..', 'server', 'pet-brain');
  }

  async start() {
    if (!this._getConfig().brain.enabled) {
      this._setState('offline', '大脑已关闭');
      return;
    }
    await this.stop();
    this._setState('starting');

    const out = path.join(this._logDir, 'brain.out');
    fs.mkdirSync(this._logDir, { recursive: true });
    const fd = fs.openSync(out, 'a');
    const env = { ...process.env, PYTHONUTF8: '1' };
    delete env.ELECTRON_RUN_AS_NODE;

    const sessionsDir = this._getConfig().brain.sessions
      ? path.resolve(this._getConfig().brain.sessions)
      : path.join(this.brainDir(), 'sessions');
    const args = [
      path.join(this.brainDir(), 'server.py'),
      '--port', String(this.port),
      '--sessions', sessionsDir
    ];
    args.push('--workspace', this.workspace());

    try {
      this._child = spawn(this.pythonPath(), args, {
        cwd: this.brainDir(),
        env,
        stdio: ['ignore', fd, fd],
        detached: false
      });
    } catch (err) {
      fs.closeSync(fd);
      this._setState('offline', `起不来：${err.message}`);
      return;
    }
    fs.closeSync(fd);
    this._child.on('exit', (code) => {
      this._child = null;
      if (this._state !== 'offline') this._setState('offline', `大脑进程退出（${code}）`);
    });

    const ok = await this._waitReady();
    if (!ok) {
      this._setState('offline', '大脑没有在预期时间内就绪');
      return;
    }
    await this._probeOnce();
    this._startHealthLoop();
  }

  async _waitReady() {
    const deadline = Date.now() + READY_TIMEOUT_MS;
    while (Date.now() < deadline) {
      if (await this._health()) return true;
      await new Promise((r) => setTimeout(r, 300));
    }
    return false;
  }

  _startHealthLoop() {
    this._stopHealthLoop();
    this._healthTimer = setInterval(() => { this._probeOnce(); }, HEALTH_EVERY_MS);
  }

  _stopHealthLoop() {
    if (this._healthTimer) clearInterval(this._healthTimer);
    this._healthTimer = null;
  }

  async _probeOnce() {
    const body = await this._health();
    if (body) {
      this._healthFails = 0;
      if (body.ready === false) this._setState('no-key', body.reason || '缺少模型凭据');
      else this._setState('online');
      return;
    }
    this._healthFails += 1;
    if (this._healthFails >= HEALTH_FAILS_TO_OFFLINE) this._setState('offline', '连不上大脑');
  }

  async _health() {
    try {
      const res = await fetch(`http://127.0.0.1:${this.port}/health`, {
        signal: AbortSignal.timeout(1500)
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  async stop() {
    this._stopHealthLoop();
    if (this._turn) {
      try { this._turn.abort(); } catch {}
      this._turn = null;
    }
    if (!this._child) return;
    const child = this._child;
    try {
      await fetch(`http://127.0.0.1:${this.port}/quit`, { method: 'POST', signal: AbortSignal.timeout(1500) });
    } catch {}
    await new Promise((resolve) => {
      const timer = setTimeout(() => {
        try { child.kill(); } catch {}
        resolve();
      }, 3000);
      child.once('exit', () => { clearTimeout(timer); resolve(); });
    });
    this._child = null;
  }

  async restart() {
    await this.stop();
    this._setState('starting');
    await this.start();
  }

  async cancel() {
    try { await fetch(`http://127.0.0.1:${this.port}/cancel`, { method: 'POST', signal: AbortSignal.timeout(1500) }); } catch {}
    if (this._turn) { try { this._turn.abort(); } catch {} }
  }

  async reset() {
    try { await fetch(`http://127.0.0.1:${this.port}/reset`, { method: 'POST', signal: AbortSignal.timeout(2000) }); } catch {}
    this.emit('reset');
  }

  async thread() {
    try {
      const res = await fetch(`http://127.0.0.1:${this.port}/thread`, { signal: AbortSignal.timeout(2000) });
      if (!res.ok) return [];
      const body = await res.json();
      return Array.isArray(body.messages) ? body.messages : [];
    } catch {
      return [];
    }
  }

  /**
   * 跑一轮。事件通过 'event' 发出去：status / sentence / done / error。
   * context = { workspace, sessions }
   */
  async send(text, context = {}) {
    this._turn = new AbortController();
    try {
      const res = await fetch(`http://127.0.0.1:${this.port}/turn`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, workspace: context.workspace, sessions: context.sessions || [] }),
        signal: this._turn.signal
      });
      if (!res.ok || !res.body) {
        this.emit('event', { type: 'error', code: 'internal', message: `大脑返回 ${res.status}` });
        this.emit('event', { type: 'done', reason: 'aborted' });
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let sawDone = false;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let split;
        while ((split = buffer.indexOf('\n\n')) >= 0) {
          const frame = buffer.slice(0, split);
          buffer = buffer.slice(split + 2);
          const parsed = parseFrame(frame);
          if (parsed) {
            if (parsed.type === 'done') sawDone = true;
            this.emit('event', parsed);
          }
        }
      }
      // 连接被关掉（大脑退出、被中止）时流不会带 done：补一条，别让界面一直转。
      if (!sawDone) this.emit('event', { type: 'done', reason: 'aborted' });
    } catch (err) {
      if (err.name === 'AbortError') {
        // 自己停的：服务端也会收尾，但这条流已经断了，界面要靠这一条复位。
        this.emit('event', { type: 'done', reason: 'aborted' });
      } else {
        this.emit('event', { type: 'error', code: 'offline', message: err.message });
        this.emit('event', { type: 'done', reason: 'aborted' });
        this._probeOnce();
      }
    } finally {
      this._turn = null;
    }
  }

  dispose() {
    this._stopHealthLoop();
    if (this._child) {
      try { this._child.kill(); } catch {}
      this._child = null;
    }
  }
}

function parseFrame(frame) {
  const lines = frame.split('\n');
  let event = null;
  const dataLines = [];
  for (const line of lines) {
    if (line.startsWith('event:')) event = line.slice(6).trim();
    else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
  }
  if (!event) return null;
  let data = {};
  if (dataLines.length) {
    try { data = JSON.parse(dataLines.join('\n')); } catch { return null; }
  }
  if (event === 'status') return { type: 'status', ...data };
  if (event === 'sentence') return { type: 'sentence', ...data };
  if (event === 'done') return { type: 'done', ...data };
  if (event === 'error') return { type: 'error', ...data };
  return null;
}

module.exports = { BrainClient };
