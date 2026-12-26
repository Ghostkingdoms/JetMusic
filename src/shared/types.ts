export type ThemeMode = 'light' | 'dark'
export type RepeatMode = 'off' | 'all' | 'one'

export interface Track {
  id: string
  path: string
  fileName: string
  title: string
  artist: string
  album: string
  /** Durée en secondes (0 si inconnue). */
  duration: number
  /** Nom du fichier de pochette dans le dossier de cache des pochettes. */
  coverFile: string | null
}

export interface Playlist {
  id: string
  name: string
  trackIds: string[]
  createdAt: number
}

export interface Library {
  /** Version du format de bibliothèque (permet les migrations de pochettes). */
  version: number
  folders: string[]
  tracks: Track[]
}

export interface AddResult {
  library: Library
  added: number
}

export type LyricsSource = 'manual' | 'embedded' | 'lrclib' | 'musixmatch' | 'none'

export interface LyricsLine {
  /** Temps en secondes si la ligne est synchronisée, sinon `null`. */
  time: number | null
  text: string
}

export interface LyricsResult {
  source: LyricsSource
  synced: boolean
  lines: LyricsLine[]
  instrumental?: boolean
  /** Message explicatif quand aucune parole n'est affichée. */
  message?: string
  /** Texte brut d'origine pour les paroles manuelles (édition). */
  raw?: string
}

export interface JetMusicApi {
  getLibrary: () => Promise<Library>
  addFolder: () => Promise<AddResult | null>
  addPaths: (paths: string[]) => Promise<AddResult>
  getPathForFile: (file: File) => string
  setChromeTheme: (mode: ThemeMode) => Promise<void>
  getLyrics: (trackId: string, options?: { refresh?: boolean }) => Promise<LyricsResult>
  saveManualLyrics: (trackId: string, text: string) => Promise<LyricsResult>
  clearManualLyrics: (trackId: string) => Promise<LyricsResult>
}
