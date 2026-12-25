import { app } from 'electron'
import { createHash } from 'node:crypto'
import { promises as fs } from 'node:fs'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { parseFile, type ICommonTagsResult, type IFormat } from 'music-metadata'
import type { AddResult, Library, Track } from '../shared/types'

export const AUDIO_EXTENSIONS = new Set([
  '.mp3',
  '.m4a',
  '.aac',
  '.flac',
  '.wav',
  '.ogg',
  '.opus'
])

const COVER_NAMES = ['cover.jpg', 'cover.jpeg', 'cover.png', 'cover.webp', 'folder.jpg', 'folder.jpeg', 'folder.png', 'front.jpg']

const IMAGE_EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
}

function pathKey(p: string): string {
  const normalized = resolve(p)
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized
}

function trackId(filePath: string): string {
  return createHash('sha1').update(pathKey(filePath)).digest('hex').slice(0, 16)
}

function libraryFile(): string {
  return join(app.getPath('userData'), 'library.json')
}

function coversDir(): string {
  return join(app.getPath('userData'), 'covers')
}

export async function loadLibrary(): Promise<Library> {
  try {
    const raw = await fs.readFile(libraryFile(), 'utf8')
    const data = JSON.parse(raw) as Partial<Library>
    const tracks = Array.isArray(data.tracks)
      ? data.tracks.filter((t): t is Track => Boolean(t) && typeof t.path === 'string' && typeof t.id === 'string')
      : []
    const folders = Array.isArray(data.folders)
      ? data.folders.filter((f): f is string => typeof f === 'string')
      : []
    return { folders, tracks }
  } catch {
    return { folders: [], tracks: [] }
  }
}

async function saveLibrary(library: Library): Promise<void> {
  const file = libraryFile()
  await fs.mkdir(dirname(file), { recursive: true })
  await fs.writeFile(file, JSON.stringify(library, null, 2), 'utf8')
}

function isAudioFile(filePath: string): boolean {
  return AUDIO_EXTENSIONS.has(extname(filePath).toLowerCase())
}

async function collectAudioFiles(dir: string): Promise<string[]> {
  const found: string[] = []
  let entries
  try {
    entries = await fs.readdir(dir, { withFileTypes: true })
  } catch (error) {
    console.warn('[JetMusic] Dossier illisible :', dir, error)
    return found
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue
    const fullPath = join(dir, entry.name)
    if (entry.isDirectory()) {
      found.push(...(await collectAudioFiles(fullPath)))
    } else if (entry.isFile() && isAudioFile(entry.name)) {
      found.push(fullPath)
    }
  }
  return found
}

async function saveCover(trackIdValue: string, data: Uint8Array, mime: string | undefined): Promise<string> {
  const ext = (mime && IMAGE_EXT_BY_MIME[mime.toLowerCase()]) || '.jpg'
  const dir = coversDir()
  await fs.mkdir(dir, { recursive: true })
  const fileName = `${trackIdValue}${ext}`
  await fs.writeFile(join(dir, fileName), Buffer.from(data))
  return fileName
}

async function findEmbeddedCover(common: ICommonTagsResult | undefined, id: string): Promise<string | null> {
  const pictures = common?.picture ?? []
  if (!pictures.length) return null
  const picture = pictures.reduce((best, current) =>
    (current.data?.length ?? 0) > (best.data?.length ?? 0) ? current : best
  )
  if (!picture?.data?.length) return null
  try {
    return await saveCover(id, picture.data, picture.format)
  } catch (error) {
    console.warn('[JetMusic] Pochette illisible :', error)
    return null
  }
}

async function findFolderCover(filePath: string, id: string): Promise<string | null> {
  const dir = dirname(filePath)
  for (const name of COVER_NAMES) {
    try {
      const candidate = join(dir, name)
      const stat = await fs.stat(candidate)
      if (!stat.isFile()) continue
      const data = await fs.readFile(candidate)
      const mime = IMAGE_EXT_BY_MIME[extname(name) === '.jpeg' ? 'image/jpeg' : `image/${extname(name).slice(1)}`]
      return await saveCover(id, data, mime ?? 'image/jpeg')
    } catch {
      // On essaie le nom suivant.
    }
  }
  return null
}

async function buildTrack(filePath: string): Promise<Track> {
  const normalized = resolve(filePath)
  const id = trackId(normalized)
  const fallbackTitle = basename(normalized, extname(normalized)).replace(/^\d+\s*[-._)]\s*/, '').trim()

  let common: ICommonTagsResult | undefined
  let format: IFormat | undefined
  try {
    const parsed = await parseFile(normalized, { duration: true })
    common = parsed.common
    format = parsed.format
  } catch (error) {
    console.warn('[JetMusic] Métadonnées illisibles :', normalized, error)
  }

  let coverFile = await findEmbeddedCover(common, id)
  if (!coverFile) coverFile = await findFolderCover(normalized, id)

  return {
    id,
    path: normalized,
    fileName: basename(normalized),
    title: common?.title?.trim() || fallbackTitle || basename(normalized),
    artist: common?.artist?.trim() || common?.albumArtist?.trim() || 'Artiste inconnu',
    album: common?.album?.trim() || '',
    duration: format?.duration && Number.isFinite(format.duration) ? format.duration : 0,
    coverFile
  }
}

export async function addPathsToLibrary(inputPaths: string[]): Promise<AddResult> {
  const library = await loadLibrary()
  const knownPaths = new Set(library.tracks.map((track) => pathKey(track.path)))
  const knownFolders = new Set(library.folders.map((folder) => pathKey(folder)))
  let changed = false
  const files: string[] = []

  for (const input of inputPaths) {
    if (typeof input !== 'string' || !input.trim()) continue
    let stat
    try {
      stat = await fs.stat(input)
    } catch {
      continue
    }
    if (stat.isDirectory()) {
      const folder = resolve(input)
      if (!knownFolders.has(pathKey(folder))) {
        library.folders.push(folder)
        knownFolders.add(pathKey(folder))
        changed = true
      }
      files.push(...(await collectAudioFiles(folder)))
    } else if (stat.isFile() && isAudioFile(input)) {
      files.push(resolve(input))
    }
  }

  const added: Track[] = []
  for (const file of files) {
    const key = pathKey(file)
    if (knownPaths.has(key)) continue
    knownPaths.add(key)
    added.push(await buildTrack(file))
  }

  if (added.length) {
    library.tracks.push(...added)
    changed = true
  }

  if (changed) await saveLibrary(library)
  return { library, added: added.length }
}
