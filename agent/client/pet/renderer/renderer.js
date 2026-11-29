// 宠物窗口：三态外观、状态气泡、对话卡、桌面速问。
// 大脑事件由主进程转发进来；这里只负责显示与输入，不直接连服务。

// 宠物尺寸由主进程按 pet.config.json 的 window.petSize 通过查询参数传进来。
const sizeParam = new URLSearchParams(location.search).get('size');
if (sizeParam && Number(sizeParam) > 0) {
  document.documentElement.style.setProperty('--pet-size', `${sizeParam}px`);
}

const pet = document.getElementById('pet');
const petImg = document.getElementById('pet-img');
const bubbleElement = document.getElementById('bubble');
const bubbleText = document.getElementById('bubble-text');

const chat = document.getElementById('chat');
const chatPath = document.getElementById('chat-path');
const chatBanner = document.getElementById('chat-banner');
const chatSettingsBtn = document.getElementById('chat-settings-btn');
const chatSettingsPanel = document.getElementById('chat-settings-panel');
const settingAutoHide = document.getElementById('setting-bubble-autohide');
const settingsStatus = document.getElementById('settings-status');
const settingsSave = document.getElementById('settings-save');
const chatOpenBtn = document.getElementById('chat-open');
const chatAskBtn = document.getElementById('chat-ask');
const capsule = document.getElementById('capsule');
const chatCollapseBtn = document.getElementById('chat-collapse');
const chatClearBtn = document.getElementById('chat-clear');
const chatAvatar = document.getElementById('chat-avatar');
const chatList = document.getElementById('chat-list');
const chatEmpty = document.getElementById('chat-empty');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const chatSendBtn = document.getElementById('chat-send');
const quickBox = document.getElementById('quick-box');
const quickInput = document.getElementById('quick-input');
const quickClose = document.getElementById('quick-close');

const ASSETS = {
  idle: '../assets/idle.svg',
  working: '../assets/working.svg',
  alert: '../assets/alert.svg'
};

const view = {
  state: window.petAPI.initialState || 'idle',
  detail: null,     // 聚合结果里的 main
  sessions: 1,
  alerts: 0,
  chatOpen: window.petAPI.initialChat === true,
  quickOpen: false,
  brain: { state: 'starting', reason: '' },
  turn: { active: false, phase: '', tool: '', text: '', expanded: false, question: '' },
  messages: [],     // {from:'user'|'pet'|'activity', text, ts, quick?, queued?, expanded?}
  workspace: '',    // 页眉显示的路径
  settings: { bubble: { autoHideSeconds: 10 }, maxSeconds: 3600 },
  settingsOpen: false
};

// 气泡是瞬时的：事件推动它出现，时间或手势把它收回去。
// 常驻的是对话卡，不是气泡——气泡只是「宠物刚说了句话」的那一下。
// 规则、计时、到期全在 BubbleRules 里；这里只负责在它说「变了」之后重绘。
const bubble = window.BubbleRules.createBubble({
  getConfig: () => view.settings.bubble,
  schedule: (fn, ms) => setTimeout(fn, ms),
  cancel: (handle) => clearTimeout(handle),
  onChange: () => renderBubble()
});

// 主动消息按 id 去重：状态每次广播都会带上最近几条，窗口只显示没见过的。
let lastNoticeId = 0;
let noticeBaselineSet = false;

const sessionLabel = window.Labels.sessionLabel;

if (window.petAPI.initialState === 'working') {
  view.detail = { state: 'working', tool: 'Read', reads: 12, consecutiveLimit: 25 };
} else if (window.petAPI.initialState === 'alert') {
  view.detail = { state: 'alert', reads: 25 };
  view.alerts = 1;
}

const MAX_MESSAGES = 500;

function pushMessage(m) {
  view.messages.push(m);
  if (view.messages.length > MAX_MESSAGES) view.messages.splice(0, view.messages.length - MAX_MESSAGES);
}

const statusText = window.Labels.statusText;

function clockOf(ts) {
  const d = new Date(ts || Date.now());
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ---------- 大脑状态 ----------

function brainReady() {
  return view.brain.state === 'online';
}

function brainBanner() {
  if (view.brain.state === 'online' || view.brain.state === 'starting') return '';
  if (view.brain.state === 'no-key') return `大脑缺少模型凭据：${view.brain.reason || ''}（设置 DEEPSEEK_API_KEY 后重启大脑）`;
  return `大脑离线${view.brain.reason ? `：${view.brain.reason}` : ''} · 右键桌宠可重启`;
}

function isRunning() {
  return view.turn.active;
}

// ---------- 渲染：消息 ----------

function messageNode(m) {
  const row = document.createElement('div');
  row.className = `chat-msg ${m.from === 'user' ? 'from-user' : 'from-pet'}${m.queued ? ' queued' : ''}`;
  const role = document.createElement('span');
  role.className = 'chat-role';
  const who = m.from === 'user' ? '你' : '桌宠';
  const tag = m.quick ? ' · 桌面速问' : m.queued ? ' · 待发' : '';
  role.textContent = `${who} · ${clockOf(m.ts)}${tag}`;
  row.append(role, document.createTextNode(m.text));
  if (m.more) {
    const btn = document.createElement('button');
    btn.className = 'chat-more';
    btn.textContent = m.expanded ? '收起' : `展开（还有 ${m.more} 句）`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      m.expanded = !m.expanded;
      renderMessages();
    });
    row.append(btn);
  }
  return row;
}

function renderMessages() {
  const atBottom = chatList.scrollHeight - chatList.clientHeight - chatList.scrollTop < 4;
  const visible = [];
  for (const m of view.messages) {
    if (m.hidden) continue;
    visible.push(messageNode(m));
  }
  // 本轮进行中的一行过程。
  if (isRunning() && (view.turn.phase === 'thinking' || view.turn.phase === 'tool')) {
    const line = document.createElement('div');
    line.className = 'chat-activity';
    line.textContent = view.turn.phase === 'thinking' ? '在想…' : view.turn.tool;
    visible.push(line);
  }
  chatEmpty.classList.toggle('hidden', visible.length > 0);
  chatList.replaceChildren(...visible, chatEmpty);
  if (atBottom) chatList.scrollTop = chatList.scrollHeight;
}

// ---------- 渲染：气泡与胶囊 ----------

/**
 * 让气泡回应一个事件。规则、计时、到期都在 BubbleRules 里；
 * 这里只把事件转给它，重绘由它的 onChange 回调触发。
 *
 * 事件类型：thinking / tool / sentence（跟着轮次，不计时）、
 *          finished / external / error（出现后按配置秒数收起）。
 */
function showBubble(event) {
  bubble.tell(event);
}

function hideBubble() {
  bubble.dismiss();
}

function renderBubble() {
  const state = bubble.view();
  if (view.chatOpen || !state.visible) {
    bubbleElement.classList.add('hidden');
    return;
  }
  bubbleText.textContent = state.text;
  bubbleElement.classList.toggle('status', state.tone === 'status');
  bubbleElement.classList.remove('hidden');
}

function renderCapsule() {
  quickBox.classList.toggle('hidden', !view.quickOpen);
  capsule.classList.toggle('hidden', view.quickOpen || view.chatOpen);
}

function renderChrome() {
  chatPath.textContent = view.workspace ? shortPath(view.workspace) : '';
  // 卡片窄，路径只留末两级；完整路径挂在悬停提示上。
  chatPath.title = view.workspace || '';
  const banner = brainBanner();
  chatBanner.textContent = banner;
  chatBanner.classList.toggle('hidden', !banner);

  const running = isRunning();
  chatSendBtn.textContent = running ? '停止' : '发送';
  chatSendBtn.classList.toggle('stop', running);
  chatSendBtn.disabled = !running && !brainReady();
  chatInput.disabled = !running && !brainReady();
  chatInput.placeholder = brainReady() ? '说点什么…' : '大脑离线';
  quickInput.disabled = !brainReady();
  quickInput.placeholder = brainReady() ? '问一句…' : '大脑离线';
}

const shortPath = window.Labels.shortPath;

function render() {
  pet.dataset.state = view.state;
  petImg.src = ASSETS[view.state] || '../assets/unknown.svg';
  chatAvatar.src = ASSETS[view.state] || '../assets/unknown.svg';

  if (view.chatOpen) {
    chat.classList.remove('hidden');
  } else {
    chat.classList.add('hidden');
  }
  renderBubble();
  renderCapsule();
  renderChrome();
  capsule.classList.toggle('unread', view.unread === true);
}

// ---------- 大脑事件 ----------

function onBrainStatus(status) {
  const wasReady = brainReady();
  view.brain = status;
  if (status.workspace && !view.sessionWorkspace) view.workspace = status.workspace;
  if (!wasReady && brainReady()) loadThread();
  renderChrome();
  renderBubble();
}

function onBrainEvent(event) {
  if (event.type === 'turn-start') {
    // 主进程开始跑下一条：把对应的待发转成进行中。
    const idx = view.messages.findIndex((m) => m.queued && m.text === event.text);
    if (idx >= 0) view.messages[idx].queued = false;
    view.turn = { active: true, phase: 'thinking', tool: '', text: '', expanded: false, question: event.text };
    if (event.workspace) view.workspace = event.workspace;
    renderMessages();
    showBubble({ type: 'thinking', text: '在想…' });
    renderChrome();
    return;
  }
  if (event.type === 'status') {
    view.turn.phase = event.kind;
    if (event.kind === 'tool') view.turn.tool = event.label;
    renderMessages();
    showBubble(event.kind === 'tool'
      ? { type: 'tool', label: event.label }
      : { type: 'thinking', text: '在想…' });
    return;
  }
  if (event.type === 'sentence') {
    view.turn.phase = 'answering';
    view.turn.text += event.text;
    // 卡片里同一条气泡随句子变长：把本轮回复放进 messages 的最后一条。
    const last = view.messages[view.messages.length - 1];
    if (last && last.live) last.text = view.turn.text;
    else pushMessage({ from: 'pet', text: view.turn.text, ts: Date.now(), live: true });
    renderMessages();
    // 说话的过程中气泡跟着长，不开始计时；说完（done）才开始。
    showBubble({ type: 'sentence', text: view.turn.text });
    return;
  }
  if (event.type === 'done') {
    finishTurn(event.reason, event.sentences);
    return;
  }
  if (event.type === 'error') {
    const text = event.code === 'auth' ? '大脑没有模型凭据。' : `大脑出错了：${event.message || '未知错误'}`;
    pushMessage({ from: 'pet', text, ts: Date.now() });
    renderMessages();
    showBubble({ type: 'error', text });
  }
}

// 停：取消当前轮，并丢掉还没发出去的待发。
function stopTurn() {
  window.petAPI.brainCancel();
  // 待发就是消息上的 queued 标记；主进程会丢掉它自己的队列。
  view.messages = view.messages.filter((m) => !m.queued);
  renderMessages();
  renderChrome();
}

function finishTurn(reason, sentences) {
  const last = view.messages[view.messages.length - 1];
  let spoken = '';
  if (last && last.live) {
    last.live = false;
    // 折叠用与大脑同一套切句规则（renderer/sentence.js）；大脑在 done 里
    // 报了这一轮说了几句时优先用它——那是这一轮的真实数字。
    const total = Number.isFinite(sentences) && sentences > 0
      ? sentences
      : window.SentenceRules.splitSentences(last.text).length;
    last.more = total > 3 ? total - 3 : 0;
    last.expanded = false;
    spoken = last.text;
    if (!last.text && reason === 'aborted') view.messages.pop();
  } else if (reason === 'aborted') {
    // 一个字没说就停了：不留下空气泡。
  }
  if (reason === 'limit') {
    const note = '这一轮太长，我先停了。可以问细一点，或者让我接着看。';
    pushMessage({ from: 'pet', text: note, ts: Date.now() });
    spoken = note;
  }
  view.turn = { active: false, phase: '', tool: '', text: '', expanded: false, question: '' };
  renderMessages();
  // 这一轮说完了：气泡停留一会儿再收起；从没说过话就什么都不显示。
  if (spoken) showBubble({ type: 'finished', text: spoken });
  else hideBubble();
  renderChrome();
}

// ---------- 线程回放 ----------

function loadThread() {
  if (!window.petAPI.brainThread) return;
  window.petAPI.brainThread().then((rows) => {
    if (!Array.isArray(rows) || rows.length === 0) return;
    if (isRunning() || view.messages.some((m) => m.queued)) return;
    view.messages = rows.slice(-20).map((r, i) => ({
      from: r.role === 'user' ? 'user' : 'pet',
      text: r.text,
      ts: r.ts,
      hidden: i < rows.slice(-20).length - 10 ? false : false
    }));
    renderMessages();
    renderBubble();
  });
}

// ---------- 主动消息（Stop 钩子） ----------

function applyNotices(list) {
  if (!Array.isArray(list)) return;
  if (!noticeBaselineSet) {
    noticeBaselineSet = true;
    lastNoticeId = list.reduce((max, n) => Math.max(max, n.id || 0), 0);
    return;
  }
  const fresh = list.filter((n) => n.id > lastNoticeId);
  if (fresh.length === 0) return;
  lastNoticeId = fresh.reduce((max, n) => Math.max(max, n.id), lastNoticeId);
  for (const n of fresh) {
    pushMessage({ from: 'pet', text: `这一轮结束了 · ${sessionLabel(n)}`, ts: n.ts });
  }
  renderMessages();
  if (!view.chatOpen) { view.unread = true; render(); }
}

// ---------- 状态 ----------

function setChat(open) {
  if (view.chatOpen === open) return;
  view.chatOpen = open;
  view.quickOpen = false;
  if (open) view.unread = false;
  document.body.classList.toggle('chat', open);
  // 打开对话卡就把气泡收掉：详情已经在卡里，气泡再挂着没有意义。
  if (open) hideBubble();
  if (!open) closeSettings();
  render();
  window.petAPI.setChat(open);
  if (open) {
    loadThread();
    chatInput.focus();
    chatList.scrollTop = chatList.scrollHeight;
  }
}

function openQuick() {
  if (!brainReady()) return;
  view.quickOpen = true;
  renderCapsule();
  quickInput.value = '';
  quickInput.focus();
}

function closeQuick() {
  view.quickOpen = false;
  quickInput.value = '';
  renderCapsule();
}

function submitTurn(text, { quick = false } = {}) {
  const trimmed = String(text || '').trim();
  if (!trimmed || !brainReady()) return false;
  // 正在跑：进待发；否则立刻标为进行中。
  const running = isRunning() || view.messages.some((m) => m.queued);
  pushMessage({ from: 'user', text: trimmed, ts: Date.now(), quick, queued: running });
  if (!running) view.turn = { active: true, phase: 'thinking', tool: '', text: '', expanded: false, question: trimmed };
  window.petAPI.brainSend(trimmed);
  renderMessages();
  if (!running) showBubble({ type: 'thinking', text: '在想…' });
  renderChrome();
  return true;
}

// 清空只清窗口里这份：服务端线程不受影响。
function clearChat() {
  window.petAPI.brainReset();
  view.messages = [];
  view.turn = { active: false, phase: '', tool: '', text: '', expanded: false, question: '' };
  view.unread = false;
  renderMessages();
  hideBubble();
  renderChrome();
}

// ---------- 设置面板 ----------

async function openSettings() {
  view.settingsOpen = true;
  chat.classList.add('settings-open');
  chatSettingsPanel.classList.remove('hidden');
  settingsStatus.textContent = '';
  try {
    const current = await window.petAPI.settingsGet();
    // 等回来的这段时间卡片可能已经收了：别把面板开在一张看不见的卡上。
    if (!view.chatOpen) return;
    if (current && current.bubble) {
      view.settings.bubble = current.bubble;
      view.settings.maxSeconds = current.maxSeconds || view.settings.maxSeconds;
      settingAutoHide.max = String(view.settings.maxSeconds);
      settingAutoHide.value = String(current.bubble.autoHideSeconds);
    }
  } catch {
    settingAutoHide.value = String(view.settings.bubble.autoHideSeconds);
  }
}

function closeSettings() {
  view.settingsOpen = false;
  chat.classList.remove('settings-open');
  chatSettingsPanel.classList.add('hidden');
}

async function saveSettings() {
  const seconds = Number(settingAutoHide.value);
  const max = view.settings.maxSeconds;
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > max) {
    settingsStatus.textContent = `请填 0 到 ${max} 之间的秒数`;
    settingsStatus.style.color = '#f0a19e';
    return;
  }
  try {
    const saved = await window.petAPI.saveBubbleSettings({ autoHideSeconds: seconds });
    view.settings.bubble = saved.bubble;
    settingAutoHide.value = String(saved.bubble.autoHideSeconds);
    settingsStatus.textContent = '已保存';
    settingsStatus.style.color = '#7cbf8e';
  } catch (err) {
    settingsStatus.textContent = `保存失败：${err.message}`;
    settingsStatus.style.color = '#f0a19e';
  }
}

// ---------- 交互 ----------

chatOpenBtn.addEventListener('click', () => setChat(true));
capsule.addEventListener('click', (e) => {
  if (e.target.closest('#chat-open')) setChat(true);
  else if (e.target.closest('#chat-ask')) openQuick();
});
bubbleElement.addEventListener('click', () => {
  if (!bubbleElement.classList.contains('status')) setChat(true);
});
chatAskBtn.addEventListener('click', (e) => { e.stopPropagation(); openQuick(); });
chatCollapseBtn.addEventListener('click', () => setChat(false));
chatClearBtn.addEventListener('click', clearChat);
chatSettingsBtn.addEventListener('click', () => {
  if (view.settingsOpen) closeSettings();
  else openSettings();
});
settingsSave.addEventListener('click', saveSettings);
settingAutoHide.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); saveSettings(); }
});

quickClose.addEventListener('click', (e) => {
  e.stopPropagation();
  closeQuick();
});

// 输入框为空时点别处就收起；有内容时保留，不打断写了一半的问题。
quickInput.addEventListener('blur', () => {
  if (!view.quickOpen) return;
  if (!quickInput.value.trim()) closeQuick();
});

quickInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    if (submitTurn(quickInput.value, { quick: true })) closeQuick();
  } else if (e.key === 'Escape') {
    e.preventDefault();
    closeQuick();
  }
});

// 回车：空闲就发，进行中就排队（与协议一致）。
chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (submitTurn(chatInput.value)) chatInput.value = '';
});

// 按钮：进行中是「停止」，空闲是「发送」。
chatSendBtn.addEventListener('click', (e) => {
  e.preventDefault();
  if (isRunning()) {
    stopTurn();
    return;
  }
  if (submitTurn(chatInput.value)) chatInput.value = '';
});

function applyState(payload) {
  if (!payload || !payload.main) return;
  if (window.petAPI.initialState) return; // 截图模式：固定在 --state 指定的画面上
  const before = statusText(view);
  view.state = payload.main.state || 'idle';
  view.detail = payload.main;
  view.sessions = payload.sessions || 0;
  view.alerts = payload.alerts || 0;
  if (Array.isArray(payload.detail) && payload.detail.length) {
    const active = payload.detail.slice().sort((a, b) => (b.lastEventTs || 0) - (a.lastEventTs || 0))[0];
    if (active && active.cwd) { view.workspace = active.cwd; view.sessionWorkspace = true; }
  }
  render();
  applyNotices(payload.notices);

  // Claude Code 的状态变化也借气泡说一句：预警、开始干活这类「刚发生」的事。
  // 大脑在跑时不抢气泡——那时候气泡归大脑。
  const after = statusText(view);
  if (!view.turn.active && after && after !== before) {
    showBubble({ type: 'external', text: after });
  }
}

// Esc：速问先关；轮次在跑先停；卡片展开收起；最后退出。
window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (view.quickOpen) { closeQuick(); return; }
  if (view.chatOpen && isRunning()) { stopTurn(); return; }
  if (view.chatOpen) { setChat(false); return; }
  window.petAPI.quit();
});

window.petAPI.onState(applyState);
window.petAPI.onChat((open) => setChat(open));
window.petAPI.onBrainStatus(onBrainStatus);
window.petAPI.onBrainEvent(onBrainEvent);
window.petAPI.onBrainReset(() => {
  view.messages = [];
  renderMessages();
});

// 点窗口里宠物、胶囊、气泡、对话卡以外的空白处：气泡立刻收起。
document.addEventListener('click', (e) => {
  if (bubbleElement.classList.contains('hidden')) return;
  if (e.target.closest('#bubble, #capsule, #quick-box, #chat, #pet')) return;
  hideBubble();
});

// 气泡的自动收起秒数从配置里读一次；在设置面板里改完会再更新。
window.petAPI.settingsGet()
  .then((current) => {
    if (!current || !current.bubble) return;
    view.settings.bubble = current.bubble;
    if (current.maxSeconds) view.settings.maxSeconds = current.maxSeconds;
  })
  .catch(() => {});

window.petAPI.requestState();
window.petAPI.requestBrainStatus();
document.body.classList.toggle('chat', view.chatOpen);
render();
renderMessages();

// ---------- 只读快照 ----------
//
// 对外只暴露状态，不暴露 DOM。验证助手、排障脚本都读这一个接口，
// 页面结构怎么改都不会让它们悄悄读到 null 还以为是「没问题」。

window.petSnapshot = () => {
  const rect = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height) };
  };
  return {
    state: view.state,
    img: (petImg.src.split('/').pop() || ''),
    unread: view.unread === true,
    bubble: {
      visible: bubble.view().visible,
      text: bubble.view().text,
      tone: bubble.view().tone,
      timer: bubble.view().timer
    },
    chat: {
      open: view.chatOpen,
      settingsOpen: view.settingsOpen,
      banner: chatBanner.classList.contains('hidden') ? '' : chatBanner.textContent,
      path: chatPath.textContent,
      pathTitle: chatPath.title,
      messages: view.messages.filter((m) => !m.hidden).map((m) => ({
        from: m.from,
        text: m.text,
        queued: m.queued === true,
        live: m.live === true,
        // 折叠还剩几句：非 0 时卡片上有「展开（还有 N 句）」。
        more: m.more || 0,
        expanded: m.expanded === true
      }))
    },
    // Claude Code 的状态文字现在只在气泡里短暂出现；这里是它的当前值。
    statusText: statusText(view),
    turn: {
      active: view.turn.active,
      phase: view.turn.phase,
      queued: view.messages.filter((m) => m.queued).length
    },
    brain: view.brain.state,
    workspace: view.workspace,
    settings: { autoHideSeconds: view.settings.bubble.autoHideSeconds },
    input: {
      value: chatInput.value,
      quick: quickInput.value,
      disabled: chatInput.disabled,
      focus: (() => {
        const el = document.activeElement;
        return el ? el.id || el.className || el.tagName : null;
      })()
    },
    window: { x: window.screenX, y: window.screenY, width: window.outerWidth, height: window.outerHeight },
    pet: rect(pet)
  };
};
