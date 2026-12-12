import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('mashDesktop', {
  getInfo: () => ipcRenderer.invoke('app:get-info'),
  setExcludedHidIds: (ids: string[]) => ipcRenderer.invoke('hid:set-excluded-ids', ids),
});
