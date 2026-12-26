import { app, BrowserWindow, dialog, ipcMain, nativeImage, protocol, shell } from 'electron'
import { createReadStream, promises as fs } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { Readable } from 'node:stream'
import { electronApp, is, optimizer } from '@electron-toolkit/utils'
import { addPathsToLibrary, loadLibrary } from './library'
import { clearManualLyrics, emptyLyrics, getLyricsForTrack, saveManualLyrics } from './lyrics'
import type { ThemeMode } from '../shared/types'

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

function registerIpcHandlers(): void {
  ipcMain.handle('library:get', () => loadLibrary())

  ipcMain.handle('library:add-paths', (_event, paths: unknown) => {
    const list = Array.isArray(paths) ? paths.filter((p): p is string => typeof p === 'string') : []
    return addPathsToLibrary(list)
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
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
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
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
