import { contextBridge, ipcRenderer, webUtils } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { JetMusicApi } from '../shared/types'

const api: JetMusicApi = {
  getLibrary: () => ipcRenderer.invoke('library:get'),
  addFolder: () => ipcRenderer.invoke('library:add-folder'),
  addPaths: (paths) => ipcRenderer.invoke('library:add-paths', paths),
  getPathForFile: (file) => webUtils.getPathForFile(file),
  setChromeTheme: (mode) => ipcRenderer.invoke('window:set-theme', mode)
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (défini dans index.d.ts)
  window.electron = electronAPI
  // @ts-ignore (défini dans index.d.ts)
  window.api = api
}
