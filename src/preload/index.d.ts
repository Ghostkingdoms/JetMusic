import type { ElectronAPI } from '@electron-toolkit/preload'
import type { JetMusicApi } from '../shared/types'

declare global {
  interface Window {
    electron: ElectronAPI
    api: JetMusicApi
  }
}
