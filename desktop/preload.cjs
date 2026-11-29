const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('signalBreakDesktop', {
  onCloseRequested(callback) {
    ipcRenderer.on('signalbreak:close-requested', () => callback());
    ipcRenderer.send('signalbreak:ready');
  },
  quit: () => ipcRenderer.send('signalbreak:quit'),
  readSave: () => ipcRenderer.invoke('signalbreak:read-save'),
  writeSave: (text) => ipcRenderer.invoke('signalbreak:write-save', text),
});
