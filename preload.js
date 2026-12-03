const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('chartproApp', {
  version: () => ipcRenderer.invoke('app-version'),
  checkUpdate: () => ipcRenderer.invoke('update-check'),
  downloadUpdate: () => ipcRenderer.invoke('update-download'),
  installUpdate: () => ipcRenderer.invoke('update-install'),
  openServerFolder: () => ipcRenderer.invoke('open-folder'),
  capture: () => ipcRenderer.invoke('capture'),
  onUpdate: cb => ipcRenderer.on('update', (_e, data) => cb(data)),
});
