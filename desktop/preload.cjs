const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('signalBreakDesktop', {
  onCloseRequested(callback) {
    ipcRenderer.on('signalbreak:close-requested', () => callback());
    ipcRenderer.send('signalbreak:ready');
  },
  quit: () => ipcRenderer.send('signalbreak:quit'),
  onActive(callback) { ipcRenderer.on('signalbreak:active', (_event, active) => callback(active)); },
  windowAction: (action) => ipcRenderer.send('signalbreak:window-action', action),
  getDisplay: () => ipcRenderer.invoke('signalbreak:get-display'),
  setDisplay: (settings) => ipcRenderer.invoke('signalbreak:set-display', settings),
  steamStatus: () => ipcRenderer.invoke('signalbreak:steam-status'),
  steamAchievements: (ids) => ipcRenderer.invoke('signalbreak:steam-achievements', ids),
  steamLoad: () => ipcRenderer.invoke('signalbreak:steam-load'),
  steamWrite: (text, token) => ipcRenderer.invoke('signalbreak:steam-write', text, token),
  readSave: () => ipcRenderer.invoke('signalbreak:read-save'),
  writeSave: (text) => ipcRenderer.invoke('signalbreak:write-save', text),
});
