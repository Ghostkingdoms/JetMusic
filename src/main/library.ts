import { app } from 'electron'
import { createHash } from 'node:crypto'
import { promises as fs } from 'node:fs'
import { basename, dirname, extname, join, resolve, sep } from 'node:path'
import { parseFile, type ICommonTagsResult, type IFormat } from 'music-metadata'
import type {
  AddResult,
  DeleteTrackResult,
  Library,
  RemoveFolderResult,
  Track
} from '../shared/types'
import { ensureDailyBackup, readJsonWithRecovery, writeJsonWithBackup } from './storage'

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

/**
 * v2 : les pochettes de dossier (`cover.jpg`, `folder.*`…) ne sont plus
 * appliquées qu'aux morceaux d'un dossier contenant un seul album. Avant,
 * tous les morceaux sans pochette intégrée d'un même dossier partageaient
 * l'image du dossier, même s'ils appartenaient à des albums différents.
 */
const LIBRARY_VERSION = 2

interface ParsedMetadata {
  common?: ICommonTagsResult
  format?: IFormat
}

interface FolderCover {
  data: Buffer
  mime: string
}

interface TrackDraft {
  track: Track
  dirKey: string
  albumKey: string
}

function pathKey(p: string): string {
  const normalized = resolve(p)
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized
}

function dirKey(filePath: string): string {
  return pathKey(dirname(filePath))
}

function normalizeAlbum(album: string | null | undefined): string {
  return (album ?? '').trim().toLocaleLowerCase('fr-FR')
}

function trackId(filePath: string): string {
  return createHash('sha1').update(pathKey(filePath)).digest('hex').slice(0, 16)
}

function coversDir(): string {
  return join(app.getPath('userData'), 'covers')
}

const LIBRARY_FILE = 'library.json'

interface RawLibrary {
  exists: boolean
  version: number
  library: Library
}

function isLibraryLike(value: unknown): value is Partial<Library> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const candidate = value as Partial<Library>
  return Array.isArray(candidate.tracks) && Array.isArray(candidate.folders)
}

function sanitizeTrack(value: unknown): Track | null {
  if (!value || typeof value !== 'object') return null
  const candidate = value as Partial<Track>
  if (typeof candidate.path !== 'string' || typeof candidate.id !== 'string') return null
  if (!candidate.path.trim() || !candidate.id.trim()) return null
  const filePath = resolve(candidate.path)
  const fileName =
    typeof candidate.fileName === 'string' && candidate.fileName.trim()
      ? candidate.fileName
      : basename(filePath)
  const duration =
    typeof candidate.duration === 'number' && Number.isFinite(candidate.duration) && candidate.duration > 0
      ? candidate.duration
      : 0
  return {
    id: candidate.id,
    path: filePath,
    fileName,
    title: typeof candidate.title === 'string' && candidate.title.trim() ? candidate.title : basename(filePath, extname(filePath)),
    artist: typeof candidate.artist === 'string' && candidate.artist.trim() ? candidate.artist : 'Artiste inconnu',
    album: typeof candidate.album === 'string' ? candidate.album : '',
    duration,
    coverFile: typeof candidate.coverFile === 'string' && candidate.coverFile ? candidate.coverFile : null
  }
}

/** Nettoie des données de bibliothèque importées (ou lues depuis le disque). */
export function sanitizeLibrary(value: unknown): Library | null {
  if (!isLibraryLike(value)) return null
  const tracks = Array.isArray(value.tracks)
    ? value.tracks.map(sanitizeTrack).filter((track): track is Track => track !== null)
    : []
  const folders = Array.isArray(value.folders)
    ? [...new Set(value.folders.filter((folder): folder is string => typeof folder === 'string' && folder.trim() !== '').map((folder) => resolve(folder)))]
    : []
  const version = typeof value.version === 'number' ? value.version : 1
  return { version, folders, tracks }
}

async function readLibraryFile(): Promise<RawLibrary> {
  const read = readJsonWithRecovery(LIBRARY_FILE, isLibraryLike)
  if (read.data) {
    const candidates = read.data.tracks as unknown[]
    const tracks = candidates.map(sanitizeTrack).filter((t): t is Track => t !== null)
    const folders = Array.isArray(read.data.folders)
      ? read.data.folders.filter((f): f is string => typeof f === 'string')
      : []
    // Les bibliothèques créées avant la v2.0 n'ont pas de champ `version`.
    const version = typeof read.data.version === 'number' ? read.data.version : 1
    return { exists: true, version, library: { version, folders, tracks } }
  }
  return {
    exists: false,
    version: LIBRARY_VERSION,
    library: { version: LIBRARY_VERSION, folders: [], tracks: [] }
  }
}

async function saveLibrary(library: Library): Promise<void> {
  writeJsonWithBackup(
    LIBRARY_FILE,
    { ...library, version: LIBRARY_VERSION },
    isLibraryLike
  )
}

/** Remplace toute la bibliothèque (import d'une sauvegarde). */
export async function replaceLibrary(library: Library): Promise<Library> {
  const next: Library = {
    version: LIBRARY_VERSION,
    folders: library.folders,
    tracks: library.tracks
  }
  await saveLibrary(next)
  await cleanupOrphanCovers(next)
  return next
}

/** Crée la copie de sécurité quotidienne de la bibliothèque au démarrage. */
export function ensureLibraryBackup(): void {
  ensureDailyBackup(LIBRARY_FILE, isLibraryLike)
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

async function readFolderCover(dir: string): Promise<FolderCover | null> {
  for (const name of COVER_NAMES) {
    try {
      const candidate = join(dir, name)
      const stat = await fs.stat(candidate)
      if (!stat.isFile()) continue
      const data = await fs.readFile(candidate)
      const ext = extname(name).toLowerCase()
      const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg'
      return { data, mime }
    } catch {
      // On essaie le nom suivant.
    }
  }
  return null
}

async function parseMetadata(filePath: string): Promise<ParsedMetadata> {
  try {
    const parsed = await parseFile(filePath, { duration: true })
    return { common: parsed.common, format: parsed.format }
  } catch (error) {
    console.warn('[JetMusic] Métadonnées illisibles :', filePath, error)
    return {}
  }
}

async function buildBaseTrack(filePath: string, parsed?: ParsedMetadata): Promise<TrackDraft> {
  const normalized = resolve(filePath)
  const id = trackId(normalized)
  const fallbackTitle = basename(normalized, extname(normalized)).replace(/^\d+\s*[-._)]\s*/, '').trim()

  const meta = parsed ?? (await parseMetadata(normalized))
  const common = meta.common
  const format = meta.format
  const coverFile = await findEmbeddedCover(common, id)

  const track: Track = {
    id,
    path: normalized,
    fileName: basename(normalized),
    title: common?.title?.trim() || fallbackTitle || basename(normalized),
    artist: common?.artist?.trim() || common?.albumArtist?.trim() || 'Artiste inconnu',
    album: common?.album?.trim() || '',
    duration: format?.duration && Number.isFinite(format.duration) ? format.duration : 0,
    coverFile
  }

  return { track, dirKey: dirKey(normalized), albumKey: normalizeAlbum(track.album) }
}

/**
 * Associe l'image d'un dossier aux morceaux qui n'ont pas de pochette
 * intégrée, uniquement quand le dossier ne mélange pas plusieurs albums.
 *
 * - Dossier avec un seul album (ou aucun album tagué) : l'image du dossier
 *   est utilisée, comme avant.
 * - Dossier avec plusieurs albums : aucune image de dossier n'est appliquée
 *   aux morceaux sans pochette intégrée, pour ne pas afficher la couverture
 *   d'un autre album. Les morceaux qui ont leur propre pochette intégrée la
 *   conservent bien sûr.
 */
async function applyFolderCovers(drafts: TrackDraft[], existingTracks: Track[] = []): Promise<void> {
  const albumsByDir = new Map<string, Set<string>>()

  const registerAlbum = (dir: string, albumKey: string): void => {
    if (!albumKey) return
    let albums = albumsByDir.get(dir)
    if (!albums) {
      albums = new Set()
      albumsByDir.set(dir, albums)
    }
    albums.add(albumKey)
  }

  for (const track of existingTracks) {
    registerAlbum(dirKey(track.path), normalizeAlbum(track.album))
  }
  for (const draft of drafts) {
    registerAlbum(draft.dirKey, draft.albumKey)
  }

  const folderCovers = new Map<string, FolderCover | null>()

  for (const draft of drafts) {
    if (draft.track.coverFile) continue
    const albums = albumsByDir.get(draft.dirKey)
    const albumCount = albums?.size ?? 0
    const eligible =
      albumCount === 0 || (albumCount === 1 && draft.albumKey !== '' && albums?.has(draft.albumKey) === true)
    if (!eligible) continue

    let folderCover = folderCovers.get(draft.dirKey)
    if (folderCover === undefined) {
      folderCover = await readFolderCover(dirname(draft.track.path))
      folderCovers.set(draft.dirKey, folderCover)
    }
    if (!folderCover) continue

    try {
      draft.track.coverFile = await saveCover(draft.track.id, folderCover.data, folderCover.mime)
    } catch (error) {
      console.warn('[JetMusic] Pochette de dossier illisible :', error)
    }
  }
}

async function cleanupOrphanCovers(library: Library): Promise<void> {
  try {
    const dir = coversDir()
    const keep = new Set(
      library.tracks.map((track) => track.coverFile).filter((file): file is string => Boolean(file))
    )
    const entries = await fs.readdir(dir)
    await Promise.all(
      entries.map(async (name) => {
        if (keep.has(name)) return
        try {
          await fs.rm(join(dir, name), { force: true })
        } catch {
          // Fichier déjà supprimé ou verrouillé : sans conséquence.
        }
      })
    )
  } catch {
    // Dossier de pochettes absent.
  }
}

async function migrateLibrary(old: Library): Promise<Library> {
  console.info(`[JetMusic] Mise à jour de la bibliothèque (v${old.version} → v${LIBRARY_VERSION})…`)
  const drafts: TrackDraft[] = []

  for (const oldTrack of old.tracks) {
    let exists = false
    try {
      exists = (await fs.stat(oldTrack.path)).isFile()
    } catch {
      exists = false
    }
    if (!exists) {
      drafts.push({
        track: oldTrack,
        dirKey: dirKey(oldTrack.path),
        albumKey: normalizeAlbum(oldTrack.album)
      })
      continue
    }
    const parsed = await parseMetadata(oldTrack.path)
    drafts.push(await buildBaseTrack(oldTrack.path, parsed))
  }

  await applyFolderCovers(drafts)

  const library: Library = {
    version: LIBRARY_VERSION,
    folders: old.folders,
    tracks: drafts.map((draft) => draft.track)
  }
  await saveLibrary(library)
  await cleanupOrphanCovers(library)
  return library
}

export async function loadLibrary(): Promise<Library> {
  const raw = await readLibraryFile()
  if (!raw.exists || raw.version >= LIBRARY_VERSION) return raw.library
  try {
    return await migrateLibrary(raw.library)
  } catch (error) {
    console.warn('[JetMusic] Migration de la bibliothèque impossible :', error)
    return raw.library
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

  const drafts: TrackDraft[] = []
  for (const file of files) {
    const key = pathKey(file)
    if (knownPaths.has(key)) continue
    knownPaths.add(key)
    drafts.push(await buildBaseTrack(file))
  }

  if (drafts.length) {
    await applyFolderCovers(drafts, library.tracks)
    library.tracks.push(...drafts.map((draft) => draft.track))
    changed = true
  }

  if (library.version !== LIBRARY_VERSION) {
    library.version = LIBRARY_VERSION
    changed = true
  }

  if (changed) await saveLibrary(library)
  return { library, added: drafts.length }
}

/** Réanalyse les dossiers déjà ajoutés pour détecter les nouveaux fichiers audio. */
export async function refreshLibrary(): Promise<AddResult> {
  const library = await loadLibrary()
  if (library.folders.length === 0) return { library, added: 0 }
  return addPathsToLibrary(library.folders)
}

/** Vrai si `filePath` se trouve dans `folder` (ou est ce dossier), sans piège de préfixe. */
function isInsideFolder(filePath: string, folder: string): boolean {
  const fileKey = pathKey(filePath)
  const folderKey = pathKey(folder)
  const prefix = folderKey.endsWith(sep) ? folderKey : `${folderKey}${sep}`
  return fileKey === folderKey || fileKey.startsWith(prefix)
}

/** Retire un dossier de la bibliothèque et tous les morceaux qu'il contient (aucun fichier disque touché). */
export async function removeFolderFromLibrary(folderPath: string): Promise<RemoveFolderResult> {
  const library = await loadLibrary()
  if (typeof folderPath !== 'string' || !folderPath.trim()) {
    return { library, removedTracks: 0, removedIds: [] }
  }
  const targetKey = pathKey(folderPath)
  const folderExists = library.folders.some((folder) => pathKey(folder) === targetKey)
  if (!folderExists) return { library, removedTracks: 0, removedIds: [] }

  const removedIds: string[] = []
  const kept: Track[] = []
  for (const track of library.tracks) {
    if (isInsideFolder(track.path, folderPath)) removedIds.push(track.id)
    else kept.push(track)
  }

  library.folders = library.folders.filter((folder) => pathKey(folder) !== targetKey)
  library.tracks = kept
  await saveLibrary(library)
  await cleanupOrphanCovers(library)
  return { library, removedTracks: removedIds.length, removedIds }
}

/** Supprime définitivement un morceau : fichier audio sur le disque + entrée de bibliothèque. */
export async function deleteTrackPermanently(trackId: string): Promise<DeleteTrackResult> {
  const library = await loadLibrary()
  const track = typeof trackId === 'string' ? library.tracks.find((item) => item.id === trackId) : undefined
  if (!track) return { library, removed: false, fileDeleted: false }

  // Si plusieurs entrées pointent vers le même fichier, on ne l'efface qu'à la dernière.
  const sharedWithOthers = library.tracks.some(
    (item) => item.id !== track.id && pathKey(item.path) === pathKey(track.path)
  )
  let fileDeleted = false
  if (!sharedWithOthers) {
    try {
      await fs.unlink(track.path)
      fileDeleted = true
    } catch (error) {
      const code = (error as NodeJS.ErrnoException)?.code
      if (code !== 'ENOENT') throw error
      // Fichier déjà absent : on retire quand même l'entrée de la bibliothèque.
    }
  }

  library.tracks = library.tracks.filter((item) => item.id !== trackId)
  await saveLibrary(library)
  await cleanupOrphanCovers(library)
  return { library, removed: true, fileDeleted }
}
