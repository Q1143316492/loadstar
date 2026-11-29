const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('petAPI', {
  restart: () => ipcRenderer.send('restart'),
  requestState: () => ipcRenderer.send('request-state'),
  onState: (cb) => ipcRenderer.on('pet-state', (_e, payload) => cb(payload)),
  quit: () => ipcRenderer.send('quit'),
  setChat: (open) => ipcRenderer.send('chat-toggle', !!open),
  onChat: (cb) => ipcRenderer.on('pet-chat', (_e, open) => cb(open)),
  initialState: process.env.PET_INITIAL_STATE || null,
  initialChat: process.env.PET_INITIAL_CHAT === '1',

  // 大脑
  brainSend: (text) => ipcRenderer.send('brain-send', text),
  brainCancel: () => ipcRenderer.send('brain-cancel'),
  brainReset: () => ipcRenderer.send('brain-reset'),
  brainRestart: () => ipcRenderer.send('brain-restart'),
  brainThread: () => ipcRenderer.invoke('brain-thread'),
  requestBrainStatus: () => ipcRenderer.send('brain-status'),
  onBrainStatus: (cb) => ipcRenderer.on('pet-brain-status', (_e, status) => cb(status)),
  onBrainEvent: (cb) => ipcRenderer.on('pet-brain-event', (_e, event) => cb(event)),
  onBrainReset: (cb) => ipcRenderer.on('pet-brain-reset', () => cb()),

  // 设置
  settingsGet: () => ipcRenderer.invoke('settings-get'),
  saveBubbleSettings: (patch) => ipcRenderer.invoke('settings-save-bubble', patch)
});
