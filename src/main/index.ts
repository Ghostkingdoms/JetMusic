import { app, BrowserWindow, dialog, ipcMain, nativeImage, protocol, screen, shell } from 'electron'
import { createReadStream, promises as fs } from 'node:fs'
import { basename, extname, join, resolve } from 'node:path'
import { Readable } from 'node:stream'
import { electronApp, is, optimizer } from '@electron-toolkit/utils'
import {
  addPathsToLibrary,
  deleteTrackPermanently,
  ensureLibraryBackup,
  loadLibrary,
  refreshLibrary,
  removeFolderFromLibrary,
  replaceLibrary,
  sanitizeLibrary
} from './library'
import {
  clearManualLyrics,
  emptyLyrics,
  getLyricsForTrack,
  pruneLyricsForTracks,
  saveManualLyrics
} from './lyrics'
import {
  dayStamp,
  ensureDailyBackup,
  isPlainObject,
  readJsonWithRecovery,
  writeJsonWithBackup
} from './storage'
import type {
  BackupExportResult,
  BackupImportResult,
  Library,
  PinCommand,
  PinState,
  RemoveFolderResult,
  StoredPlayerState,
  ThemeMode
} from '../shared/types'

const AUDIO_MIME: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.flac': 'audio/flac',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.opus': 'audio/ogg'
}

const IMAGE_MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp'
}

// Doit rester synchronisé avec les couleurs `bg` / `text` de src/renderer/src/theme.ts.
const CHROME_COLORS: Record<ThemeMode, { color: string; symbolColor: string }> = {
  dark: { color: '#0E150E', symbolColor: '#E3EBDD' },
  light: { color: '#F7FBF2', symbolColor: '#16210F' }
}

const TITLE_BAR_HEIGHT = 56
/** La fenêtre « épingle » est une petite carte carrée sans cadre (cover 164 px + marge de 14 px). */
const PIN_WINDOW_SIZE = 192

/** Icônes de l'application (variantes sombre / claire du logo Note-jet). */
function themedIconPath(mode: ThemeMode): string {
  const fileName = mode === 'light' ? 'icon-light.png' : 'icon-dark.png'
  return app.isPackaged
    ? join(process.resourcesPath, fileName)
    : join(__dirname, '../../resources', fileName)
}

function themedIcon(mode: ThemeMode): Electron.NativeImage | null {
  try {
    const image = nativeImage.createFromPath(themedIconPath(mode))
    return image.isEmpty() ? null : image
  } catch {
    return null
  }
}

// Profil de données isolé (tests E2E, profils multiples) : les données de
// l'application ne doivent jamais toucher le vrai dossier %APPDATA%\JetMusic.
const customUserData = process.env['JETMUSIC_USER_DATA']?.trim()
if (customUserData) {
  const userDataPath = resolve(customUserData)
  app.setPath('userData', userDataPath)
  app.setPath('sessionData', userDataPath)
}

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'jetmusic',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true
    }
  }
])

async function streamFile(filePath: string, mimeType: string, rangeHeader: string | null): Promise<Response> {
  const stat = await fs.stat(filePath)
  if (!stat.isFile()) return new Response('Not found', { status: 404 })
  const total = stat.size
  const headers: Record<string, string> = {
    'Content-Type': mimeType,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-cache',
    // Nécessaire pour lire les pixels des pochettes dans un canvas (palette dynamique).
    'Access-Control-Allow-Origin': '*'
  }

  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim())
    if (match && (match[1] || match[2])) {
      let start = match[1] ? Number(match[1]) : 0
      let end = match[2] ? Number(match[2]) : total - 1
      if (!match[1] && match[2]) {
        start = Math.max(0, total - Number(match[2]))
        end = total - 1
      }
      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
        return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${total}` } })
      }
      end = Math.min(end, total - 1)
      const stream = Readable.toWeb(createReadStream(filePath, { start, end })) as unknown as BodyInit
      return new Response(stream, {
        status: 206,
        headers: {
          ...headers,
          'Content-Length': String(end - start + 1),
          'Content-Range': `bytes ${start}-${end}/${total}`
        }
      })
    }
  }

  const stream = Readable.toWeb(createReadStream(filePath)) as unknown as BodyInit
  return new Response(stream, {
    status: 200,
    headers: { ...headers, 'Content-Length': String(total) }
  })
}

function registerMediaProtocol(): void {
  const coversDirectory = join(app.getPath('userData'), 'covers')

  protocol.handle('jetmusic', async (request) => {
    try {
      const url = new URL(request.url)
      if (url.host !== 'local') return new Response('Not found', { status: 404 })
      const range = request.headers.get('range')

      if (url.pathname === '/audio') {
        const filePath = url.searchParams.get('path')
        if (!filePath) return new Response('Bad request', { status: 400 })
        const mime = AUDIO_MIME[extname(filePath).toLowerCase()] ?? 'application/octet-stream'
        return await streamFile(filePath, mime, range)
      }

      if (url.pathname === '/cover') {
        const file = url.searchParams.get('file')
        if (!file) return new Response('Bad request', { status: 400 })
        // `basename` empêche toute sortie du dossier des pochettes.
        const coverPath = join(coversDirectory, basename(file))
        const mime = IMAGE_MIME[extname(coverPath).toLowerCase()] ?? 'image/jpeg'
        return await streamFile(coverPath, mime, range)
      }

      return new Response('Not found', { status: 404 })
    } catch {
      return new Response('Not found', { status: 404 })
    }
  })
}

const STATE_FILE = 'state.json'

/**
 * Chemins de dialogue simulés pour les tests E2E : uniquement honorés
 * lorsque l'application tourne sur un profil isolé (JETMUSIC_USER_DATA).
 */
function e2eDialogPath(kind: 'save' | 'open'): string | null {
  if (!process.env['JETMUSIC_USER_DATA']) return null
  const value = process.env[kind === 'save' ? 'JETMUSIC_E2E_SAVE_PATH' : 'JETMUSIC_E2E_OPEN_PATH']
  return value?.trim() || null
}

function readPlayerState(): { state: StoredPlayerState | null; recovered: boolean } {
  const read = readJsonWithRecovery(STATE_FILE, isPlainObject)
  return {
    state: read.data ? (read.data as StoredPlayerState) : null,
    recovered: Boolean(read.recoveredFrom)
  }
}

function writePlayerState(state: unknown): void {
  if (!isPlainObject(state)) return
  writeJsonWithBackup(STATE_FILE, state, isPlainObject)
}

function registerIpcHandlers(): void {
  ipcMain.handle('library:get', () => loadLibrary())

  ipcMain.handle('library:add-paths', (_event, paths: unknown) => {
    const list = Array.isArray(paths) ? paths.filter((p): p is string => typeof p === 'string') : []
    return addPathsToLibrary(list)
  })

  ipcMain.handle('library:refresh', () => refreshLibrary())

  ipcMain.handle('library:remove-folder', async (_event, folder: unknown): Promise<RemoveFolderResult> => {
    if (typeof folder !== 'string') {
      return { library: await loadLibrary(), removedTracks: 0, removedIds: [] }
    }
    const result = await removeFolderFromLibrary(folder)
    if (result.removedIds.length > 0) await pruneLyricsForTracks(result.removedIds)
    return result
  })

  ipcMain.handle('library:delete-track', async (_event, trackId: unknown) => {
    if (typeof trackId !== 'string') {
      return { library: await loadLibrary(), removed: false, fileDeleted: false }
    }
    const result = await deleteTrackPermanently(trackId)
    if (result.removed) await pruneLyricsForTracks([trackId])
    return result
  })

  ipcMain.handle('library:add-folder', async (event) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    const options = {
      title: 'Choisir un dossier de musique',
      buttonLabel: 'Ajouter ce dossier',
      properties: ['openDirectory' as const]
    }
    const result = window
      ? await dialog.showOpenDialog(window, options)
      : await dialog.showOpenDialog(options)
    if (result.canceled || !result.filePaths.length) return null
    return addPathsToLibrary(result.filePaths)
  })

  ipcMain.handle('lyrics:get', (_event, trackId: unknown, options: unknown) => {
    if (typeof trackId !== 'string') return emptyLyrics()
    const refresh =
      Boolean(options) && typeof options === 'object' && (options as { refresh?: unknown }).refresh === true
    return getLyricsForTrack(trackId, refresh)
  })

  ipcMain.handle('lyrics:save-manual', (_event, trackId: unknown, text: unknown) => {
    if (typeof trackId !== 'string' || typeof text !== 'string') return emptyLyrics()
    return saveManualLyrics(trackId, text)
  })

  ipcMain.handle('lyrics:clear-manual', (_event, trackId: unknown) => {
    if (typeof trackId !== 'string') return emptyLyrics()
    return clearManualLyrics(trackId)
  })

  const fromMain = (event: Electron.IpcMainEvent | Electron.IpcMainInvokeEvent): boolean =>
    Boolean(mainWindow && !mainWindow.isDestroyed() && event.sender === mainWindow.webContents)
  const fromPin = (event: Electron.IpcMainEvent | Electron.IpcMainInvokeEvent): boolean =>
    Boolean(pinWindow && !pinWindow.isDestroyed() && event.sender === pinWindow.webContents)

  ipcMain.on('pin:enter', (event) => {
    if (fromMain(event)) openPinWindow()
  })

  ipcMain.on('pin:exit', (event) => {
    if (fromPin(event)) closePinWindow()
  })

  ipcMain.on('pin:drag-start', (event) => {
    if (fromPin(event)) startPinDrag()
  })

  ipcMain.on('pin:drag-end', (event) => {
    if (fromPin(event)) stopPinDrag()
  })

  ipcMain.handle('pin:get-state', (event) => (fromPin(event) ? pinState : null))

  ipcMain.on('pin:state', (event, state: unknown) => {
    if (!fromMain(event) || !state || typeof state !== 'object') return
    pinState = state as PinState
    if (pinWindow && !pinWindow.isDestroyed()) {
      pinWindow.webContents.send('pin:state', pinState)
    }
  })

  ipcMain.on('pin:command', (event, command: unknown) => {
    if (!fromPin(event)) return
    if (command !== 'toggle-play' && command !== 'next' && command !== 'previous') return
    if (mainWindow && !mainWindow.isDestroyed()) {
      const pinCommand: PinCommand = command
      mainWindow.webContents.send('pin:command', pinCommand)
    }
  })

  ipcMain.handle('state:get', (event) => {
    if (!fromMain(event)) return { state: null, recovered: false }
    return readPlayerState()
  })

  ipcMain.handle('state:save', (event, state: unknown) => {
    if (!fromMain(event) || !isPlainObject(state)) return
    try {
      writePlayerState(state)
    } catch (error) {
      console.warn('[JetMusic] Enregistrement de l’état impossible :', error)
    }
  })

  ipcMain.on('state:save-sync', (event, state: unknown) => {
    try {
      if (fromMain(event) && isPlainObject(state)) writePlayerState(state)
    } catch (error) {
      console.warn('[JetMusic] Enregistrement synchrone de l’état impossible :', error)
    }
    event.returnValue = true
  })

  ipcMain.handle('backup:export', async (event, state: unknown): Promise<BackupExportResult> => {
    if (!fromMain(event)) return { canceled: true }
    const simulatedPath = e2eDialogPath('save')
    let targetPath = simulatedPath
    if (!targetPath) {
      const window = BrowserWindow.fromWebContents(event.sender)
      const options: Electron.SaveDialogOptions = {
        title: 'Exporter la sauvegarde JetMusic',
        defaultPath: `JetMusic-sauvegarde-${dayStamp()}.json`,
        filters: [{ name: 'Sauvegarde JetMusic', extensions: ['json'] }]
      }
      const result = window
        ? await dialog.showSaveDialog(window, options)
        : await dialog.showSaveDialog(options)
      if (result.canceled || !result.filePath) return { canceled: true }
      targetPath = result.filePath
    }
    const library = await loadLibrary()
    const savedState = isPlainObject(state) ? state : (readPlayerState().state ?? {})
    const bundle = {
      app: 'JetMusic',
      formatVersion: 1,
      exportedAt: new Date().toISOString(),
      library,
      state: savedState
    }
    await fs.writeFile(targetPath, JSON.stringify(bundle, null, 2), 'utf8')
    return { canceled: false, filePath: targetPath }
  })

  ipcMain.handle('backup:import', async (event): Promise<BackupImportResult> => {
    if (!fromMain(event)) return { canceled: true }
    let sourcePath = e2eDialogPath('open')
    if (!sourcePath) {
      const window = BrowserWindow.fromWebContents(event.sender)
      const options: Electron.OpenDialogOptions = {
        title: 'Importer une sauvegarde JetMusic',
        properties: ['openFile'],
        filters: [{ name: 'Sauvegarde JetMusic', extensions: ['json'] }]
      }
      const result = window
        ? await dialog.showOpenDialog(window, options)
        : await dialog.showOpenDialog(options)
      if (result.canceled || !result.filePaths.length) return { canceled: true }
      sourcePath = result.filePaths[0]
    }
    const raw = await fs.readFile(sourcePath, 'utf8')
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      throw new Error('Fichier de sauvegarde illisible.')
    }
    if (!isPlainObject(parsed)) throw new Error('Format de sauvegarde invalide.')
    const bundle = parsed as { library?: unknown; state?: unknown }
    const library = sanitizeLibrary(bundle.library)
    const state = isPlainObject(bundle.state) ? bundle.state : null
    if (!library && !state) throw new Error('Aucune donnée JetMusic reconnue dans ce fichier.')
    let nextLibrary: Library | undefined
    if (library) nextLibrary = await replaceLibrary(library)
    if (state) writePlayerState(state)
    return { canceled: false, library: nextLibrary ?? (await loadLibrary()) }
  })

  ipcMain.handle('window:set-theme', (event, mode: unknown) => {
    const theme: ThemeMode = mode === 'light' ? 'light' : 'dark'
    const window = BrowserWindow.fromWebContents(event.sender)
    if (!window) return
    window.setBackgroundColor(CHROME_COLORS[theme].color)
    try {
      window.setTitleBarOverlay({
        color: CHROME_COLORS[theme].color,
        symbolColor: CHROME_COLORS[theme].symbolColor,
        height: TITLE_BAR_HEIGHT
      })
    } catch {
      // Overlay non supporté sur cette plateforme : on garde le cadre natif.
    }
    try {
      const icon = themedIcon(theme)
      if (icon) window.setIcon(icon)
    } catch {
      // Icône de fenêtre non modifiable sur cette plateforme.
    }
  })
}

let mainWindow: BrowserWindow | null = null
let pinWindow: BrowserWindow | null = null
let pinState: PinState | null = null
let pinDragTimer: NodeJS.Timeout | null = null
let isQuitting = false

function stopPinDrag(): void {
  if (pinDragTimer !== null) {
    clearInterval(pinDragTimer)
    pinDragTimer = null
  }
}

/** Déplace l'épingle en suivant le curseur système (pas de zone drag CSS : le HUD au survol reste réactif). */
function startPinDrag(): void {
  const pin = pinWindow
  if (!pin || pin.isDestroyed()) return
  stopPinDrag()
  const startCursor = screen.getCursorScreenPoint()
  const [startX, startY] = pin.getPosition()
  pinDragTimer = setInterval(() => {
    if (!pinWindow || pinWindow.isDestroyed()) {
      stopPinDrag()
      return
    }
    const cursor = screen.getCursorScreenPoint()
    pinWindow.setPosition(startX + (cursor.x - startCursor.x), startY + (cursor.y - startCursor.y))
  }, 16)
}

function openPinWindow(): void {
  if (!mainWindow || mainWindow.isDestroyed()) return
  if (pinWindow && !pinWindow.isDestroyed()) {
    if (pinWindow.isVisible()) pinWindow.focus()
    return
  }

  const bounds = mainWindow.getBounds()
  const { workArea } = screen.getDisplayMatching(bounds)
  const margin = 20
  const x = Math.min(
    Math.max(bounds.x + bounds.width - PIN_WINDOW_SIZE - margin, workArea.x + 8),
    workArea.x + workArea.width - PIN_WINDOW_SIZE - 8
  )
  const y = Math.min(
    Math.max(bounds.y + margin, workArea.y + 8),
    workArea.y + workArea.height - PIN_WINDOW_SIZE - 8
  )

  const pin = new BrowserWindow({
    x,
    y,
    width: PIN_WINDOW_SIZE,
    height: PIN_WINDOW_SIZE,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: false,
    movable: true,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    title: 'JetMusic — épingle',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      backgroundThrottling: false
    }
  })
  pinWindow = pin
  pin.setAlwaysOnTop(true, 'floating')

  pin.once('ready-to-show', () => {
    if (pin.isDestroyed()) return
    pin.show()
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.hide()
  })

  pin.on('closed', () => {
    if (pinWindow === pin) pinWindow = null
    stopPinDrag()
    if (isQuitting) return
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.show()
      mainWindow.focus()
    }
  })

  pin.webContents.setWindowOpenHandler((details) => {
    void shell.openExternal(details.url)
    return { action: 'deny' }
  })

  pin.webContents.on('did-fail-load', (_event, _code, _desc, _url, isMainFrame) => {
    if (isMainFrame && !pin.isDestroyed()) pin.close()
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    void pin.loadURL(`${process.env['ELECTRON_RENDERER_URL']}?mode=pin`)
  } else {
    void pin.loadFile(join(__dirname, '../renderer/index.html'), { query: { mode: 'pin' } })
  }
}

function closePinWindow(): void {
  if (pinWindow && !pinWindow.isDestroyed()) pinWindow.close()
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1240,
    height: 840,
    minWidth: 960,
    minHeight: 680,
    show: false,
    title: 'JetMusic',
    icon: themedIconPath('dark'),
    backgroundColor: CHROME_COLORS.dark.color,
    autoHideMenuBar: true,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: CHROME_COLORS.dark.color,
      symbolColor: CHROME_COLORS.dark.symbolColor,
      height: TITLE_BAR_HEIGHT
    },
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      backgroundThrottling: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
    if (pinWindow && !pinWindow.isDestroyed()) pinWindow.close()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    void shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    void mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.ghostkingdoms.jetmusic')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  registerMediaProtocol()
  registerIpcHandlers()
  try {
    ensureLibraryBackup()
    ensureDailyBackup(STATE_FILE, isPlainObject)
  } catch (error) {
    console.warn('[JetMusic] Sauvegardes quotidiennes impossibles :', error)
  }
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('before-quit', () => {
  isQuitting = true
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
