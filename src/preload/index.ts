import { contextBridge, ipcRenderer, webUtils } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { JetMusicApi, PinCommand, PinState } from '../shared/types'

const api: JetMusicApi = {
  getLibrary: () => ipcRenderer.invoke('library:get'),
  addFolder: () => ipcRenderer.invoke('library:add-folder'),
  addPaths: (paths) => ipcRenderer.invoke('library:add-paths', paths),
  refreshLibrary: () => ipcRenderer.invoke('library:refresh'),
  removeFolder: (folder) => ipcRenderer.invoke('library:remove-folder', folder),
  deleteTrack: (trackId) => ipcRenderer.invoke('library:delete-track', trackId),
  getState: () => ipcRenderer.invoke('state:get'),
  saveState: (state) => ipcRenderer.invoke('state:save', state),
  saveStateSync: (state) => {
    ipcRenderer.sendSync('state:save-sync', state)
  },
  exportBackup: (state) => ipcRenderer.invoke('backup:export', state),
  importBackup: () => ipcRenderer.invoke('backup:import'),
  getPathForFile: (file) => webUtils.getPathForFile(file),
  getLyrics: (trackId, options) => ipcRenderer.invoke('lyrics:get', trackId, options),
  saveManualLyrics: (trackId, text) => ipcRenderer.invoke('lyrics:save-manual', trackId, text),
  clearManualLyrics: (trackId) => ipcRenderer.invoke('lyrics:clear-manual', trackId),
  setChromeTheme: (mode) => ipcRenderer.invoke('window:set-theme', mode),
  enterPin: () => ipcRenderer.send('pin:enter'),
  exitPin: () => ipcRenderer.send('pin:exit'),
  startPinDrag: () => ipcRenderer.send('pin:drag-start'),
  endPinDrag: () => ipcRenderer.send('pin:drag-end'),
  getPinState: () => ipcRenderer.invoke('pin:get-state'),
  updatePinState: (state) => ipcRenderer.send('pin:state', state),
  onPinState: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, state: PinState): void => callback(state)
    ipcRenderer.on('pin:state', listener)
    return () => {
      ipcRenderer.removeListener('pin:state', listener)
    }
  },
  sendPinCommand: (command) => ipcRenderer.send('pin:command', command),
  onPinCommand: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, command: PinCommand): void => callback(command)
    ipcRenderer.on('pin:command', listener)
    return () => {
      ipcRenderer.removeListener('pin:command', listener)
    }
  }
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
