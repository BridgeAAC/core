const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('bridgeDesktop', {
  onOpenFile(callback) {
    ipcRenderer.removeAllListeners('bridge:open-file');
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('bridge:open-file', listener);
    ipcRenderer.send('bridge:renderer-ready');
    return () => ipcRenderer.removeListener('bridge:open-file', listener);
  },
});
