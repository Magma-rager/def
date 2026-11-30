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
  readSave: () => ipcRenderer.invoke('signalbreak:read-save'),
  writeSave: (text) => ipcRenderer.invoke('signalbreak:write-save', text),
});
