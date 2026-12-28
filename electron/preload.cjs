const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('gerakDesktop', {
  isDesktop: true,
  platform: process.platform,
  onMenuAction: (callback) => {
    const handler = (_event, action) => callback(action);
    ipcRenderer.on('menu-action', handler);
    return () => ipcRenderer.removeListener('menu-action', handler);
  },
  saveProjectFile: (defaultName, content) =>
    ipcRenderer.invoke('dialog:save-project', { defaultName, content }),
  openProjectFile: () => ipcRenderer.invoke('dialog:open-project'),
});
