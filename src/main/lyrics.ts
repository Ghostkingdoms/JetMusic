import { app } from 'electron'
import { promises as fs } from 'node:fs'
import { dirname, join } from 'node:path'
import { lyricsToLrc, parseFile } from 'music-metadata'
import type { LyricsLine, LyricsResult, Track } from '../shared/types'
import { loadLibrary } from './library'

const LRCLIB_BASE = 'https://lrclib.net/api'
const USER_AGENT = 'JetMusic/3.2.1 (https://github.com/Ghostkingdoms/JetMusic)'
const FETCH_TIMEOUT_MS = 7000

interface ParsedLyrics {
  lines: LyricsLine[]
  synced: boolean
}

interface LrclibRecord {
  id?: number
  trackName?: string
  artistName?: string
  albumName?: string
  duration?: number
  instrumental?: boolean
  plainLyrics?: string | null
  syncedLyrics?: string | null
}

interface StoredCacheEntry {
  result: LyricsResult
  updatedAt: number
}

interface LyricsStoreFile {
  manual: Record<string, string>
  cache: Record<string, StoredCacheEntry>
}

export function emptyLyrics(message = 'Aucunes paroles disponibles pour ce morceau.'): LyricsResult {
  return { source: 'none', synced: false, lines: [], message }
}

// ---------------------------------------------------------------------------
// Analyse du texte LRC / des paroles statiques
// ---------------------------------------------------------------------------

const TIME_TAG = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g
const META_TAG = /^\[([a-zA-Z#]+):[^\]]*\]$/
const WORD_TIME_TAG = /<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/g

function parseTimestamp(minutes: string, seconds: string, fraction: string | undefined): number {
  const min = Number(minutes)
  const sec = Number(seconds)
  if (!Number.isFinite(min) || !Number.isFinite(sec)) return 0
  let frac = 0
  if (fraction) {
    const digits = fraction.padEnd(3, '0').slice(0, 3)
    frac = Number(digits) / 1000
  }
  return min * 60 + sec + frac
}

/**
 * Convertit un texte de paroles (LRC avec horodatages ou texte simple) en
 * lignes exploitables par l'interface. Détecte automatiquement la synchronisation.
 */
export function parseLyricsText(raw: string): ParsedLyrics {
  const text = raw.replace(/\r\n?/g, '\n')
  const timed: LyricsLine[] = []

  for (const sourceLine of text.split('\n')) {
    const line = sourceLine.trim()
    if (!line) continue
    if (META_TAG.test(line)) continue

    const times: number[] = []
    TIME_TAG.lastIndex = 0
    let match: RegExpExecArray | null
    while ((match = TIME_TAG.exec(line)) !== null) {
      times.push(parseTimestamp(match[1], match[2], match[3]))
    }
    if (times.length === 0) continue

    const content = line.replace(TIME_TAG, '').replace(WORD_TIME_TAG, '').trim()
    if (!content) continue
    for (const time of times) {
      timed.push({ time: Math.max(0, time), text: content })
    }
  }

  if (timed.length > 0) {
    timed.sort((a, b) => (a.time ?? 0) - (b.time ?? 0))
    return { lines: timed, synced: true }
  }

  const lines: LyricsLine[] = []
  for (const sourceLine of text.split('\n')) {
    const line = sourceLine.trim()
    if (!line || META_TAG.test(line)) continue
    lines.push({ time: null, text: line })
  }
  return { lines, synced: false }
}

// ---------------------------------------------------------------------------
// Paroles intégrées au fichier audio
// ---------------------------------------------------------------------------

async function readEmbeddedLyrics(filePath: string): Promise<ParsedLyrics | null> {
  try {
    const parsed = await parseFile(filePath, { duration: false })
    const tags = parsed.common.lyrics ?? []
    let staticText: string | null = null

    for (const tag of tags) {
      const lrc = lyricsToLrc(tag, { wordTimes: false })
      if (lrc) {
        const fromLrc = parseLyricsText(lrc)
        if (fromLrc.synced && fromLrc.lines.length > 0) return fromLrc
        if (!staticText && fromLrc.lines.length > 0) {
          staticText = fromLrc.lines.map((line) => line.text).join('\n')
        }
      }
      if (!staticText) {
        const rawText = tag.text?.trim() || ''
        if (rawText) {
          const fromText = parseLyricsText(rawText)
          if (fromText.synced && fromText.lines.length > 0) return fromText
          if (fromText.lines.length > 0) staticText = fromText.lines.map((line) => line.text).join('\n')
        } else if (Array.isArray(tag.syncText) && tag.syncText.length > 0) {
          const joined = tag.syncText.map((item) => item.text).join('\n').trim()
          const fromText = parseLyricsText(joined)
          if (fromText.lines.length > 0) staticText = fromText.lines.map((line) => line.text).join('\n')
        }
      }
    }

    if (!staticText) return null
    const lines = parseLyricsText(staticText)
    return lines.lines.length > 0 ? lines : null
  } catch (error) {
    console.warn('[JetMusic] Paroles intégrées illisibles :', filePath, error)
    return null
  }
}

// ---------------------------------------------------------------------------
// Fournisseurs en ligne : LRCLIB (principal) + Musixmatch (optionnel via clé)
// ---------------------------------------------------------------------------

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’']/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function cleanTitle(title: string): string {
  return title
    .replace(/\s*[([].*?[)\]]\s*/g, ' ')
    .replace(
      /\s*[-–—]\s*(remaster(ed)?|radio edit|live|acoustic|mono|stereo|version.*|edit|mix|feat\..*)$/i,
      ' '
    )
    .trim()
}

async function fetchJson<T>(url: string, timeoutMs = FETCH_TIMEOUT_MS): Promise<T | null> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      signal: controller.signal
    })
    if (response.status === 404) return null
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return (await response.json()) as T
  } catch (error) {
    console.warn('[JetMusic] Requête paroles impossible :', url, error instanceof Error ? error.message : error)
    return null
  } finally {
    clearTimeout(timer)
  }
}

function scoreLrclibRecord(record: LrclibRecord, track: Track): number {
  const titleN = normalizeText(track.title)
  const cleanN = normalizeText(cleanTitle(track.title))
  const artistN = normalizeText(track.artist)
  const albumN = normalizeText(track.album)
  const recTitleN = normalizeText(record.trackName ?? '')
  const recArtistN = normalizeText(record.artistName ?? '')
  const recAlbumN = normalizeText(record.albumName ?? '')
  const unknownArtist = !artistN || artistN === normalizeText('Artiste inconnu')

  let score = 0
  if (recTitleN && recTitleN === titleN) score += 6
  else if (cleanN && recTitleN === cleanN) score += 5
  else if (recTitleN && titleN && (recTitleN.includes(titleN) || titleN.includes(recTitleN))) score += 3
  else score -= 3

  if (!unknownArtist) {
    if (recArtistN === artistN) score += 4
    else if (recArtistN && (recArtistN.includes(artistN) || artistN.includes(recArtistN))) score += 2
    else score -= 4
  }

  if (track.duration > 0 && record.duration && record.duration > 0) {
    const diff = Math.abs(record.duration - track.duration)
    if (diff <= 2) score += 5
    else if (diff <= 5) score += 2
    else if (diff <= 12) score -= 1
    else score -= Math.min(12, diff / 4)
  }

  if (albumN && recAlbumN && albumN === recAlbumN) score += 1
  if ((record.syncedLyrics ?? '').trim()) score += 2
  return score
}

function resultFromLrclibRecord(record: LrclibRecord): LyricsResult | null {
  const syncedRaw = (record.syncedLyrics ?? '').trim()
  if (syncedRaw) {
    const parsed = parseLyricsText(syncedRaw)
    if (parsed.synced && parsed.lines.length > 0) {
      return { source: 'lrclib', synced: true, lines: parsed.lines }
    }
  }
  const plainRaw = (record.plainLyrics ?? '').trim()
  if (plainRaw) {
    const parsed = parseLyricsText(plainRaw)
    if (parsed.lines.length > 0) {
      return { source: 'lrclib', synced: false, lines: parsed.lines }
    }
  }
  if (record.instrumental) {
    return {
      source: 'lrclib',
      synced: false,
      instrumental: true,
      lines: [{ time: null, text: 'Morceau instrumental' }]
    }
  }
  return null
}

async function searchLrclib(track: Track): Promise<LyricsResult | null> {
  const artistKnown = Boolean(track.artist) && normalizeText(track.artist) !== normalizeText('Artiste inconnu')
  const queries: Array<{ track_name: string; artist_name?: string }> = []
  const cleaned = cleanTitle(track.title)
  queries.push({ track_name: track.title, ...(artistKnown ? { artist_name: track.artist } : {}) })
  if (cleaned && normalizeText(cleaned) !== normalizeText(track.title)) {
    queries.push({ track_name: cleaned, ...(artistKnown ? { artist_name: track.artist } : {}) })
  }

  let best: { record: LrclibRecord; score: number } | null = null
  for (const query of queries) {
    const params = new URLSearchParams(query)
    const data = await fetchJson<unknown>(`${LRCLIB_BASE}/search?${params.toString()}`)
    if (!Array.isArray(data)) continue
    for (const item of data) {
      if (!item || typeof item !== 'object') continue
      const record = item as LrclibRecord
      const candidate = resultFromLrclibRecord(record)
      if (!candidate) continue
      const score = scoreLrclibRecord(record, track)
      const current = best
      if (!current || score > current.score) best = { record, score }
    }
    if (best && best.score >= 10) break
  }

  if (!best || best.score < 5) return null
  return resultFromLrclibRecord(best.record)
}

function musixmatchKey(): string | null {
  const key = process.env.JETMUSIC_MUSIXMATCH_KEY ?? process.env.MUSIXMATCH_API_KEY
  return key && key.trim() ? key.trim() : null
}

async function searchMusixmatch(track: Track): Promise<LyricsResult | null> {
  const key = musixmatchKey()
  if (!key) return null
  try {
    const base = 'https://api.musixmatch.com/ws/1.1'
    const trackParams = new URLSearchParams({ q_track: track.title, q_artist: track.artist, apikey: key })
    const match = await fetchJson<{
      message?: { header?: { status_code?: number }; body?: { track?: { track_id?: number; has_subtitles?: number } } }
    }>(`${base}/matcher.track.get?${trackParams.toString()}`)
    const trackBody = match?.message?.body?.track
    const trackId = trackBody?.track_id
    if (!trackId) return null

    if (trackBody.has_subtitles) {
      const subParams = new URLSearchParams({
        track_id: String(trackId),
        subtitle_format: 'lrc',
        apikey: key
      })
      const sub = await fetchJson<{
        message?: { body?: { subtitle?: { subtitle_body?: string } } }
      }>(`${base}/track.subtitle.get?${subParams.toString()}`)
      const lrc = sub?.message?.body?.subtitle?.subtitle_body?.trim()
      if (lrc) {
        const parsed = parseLyricsText(lrc)
        if (parsed.synced && parsed.lines.length > 0) {
          return { source: 'musixmatch', synced: true, lines: parsed.lines }
        }
      }
    }

    const lyricsParams = new URLSearchParams({ track_id: String(trackId), apikey: key })
    const lyrics = await fetchJson<{
      message?: { body?: { lyrics?: { lyrics_body?: string } } }
    }>(`${base}/track.lyrics.get?${lyricsParams.toString()}`)
    const raw = lyrics?.message?.body?.lyrics?.lyrics_body
    if (raw && raw.trim()) {
      // Le corps gratuit Musixmatch se termine par une mention de licence.
      const cleaned = raw
        .replace(/\n*\*{3,}.*$/s, '')
        .replace(/\(?\s*\d+% of lyrics.*$/im, '')
        .trim()
      const parsed = parseLyricsText(cleaned)
      if (parsed.lines.length > 0) {
        return { source: 'musixmatch', synced: parsed.synced, lines: parsed.lines }
      }
    }
    return null
  } catch (error) {
    console.warn('[JetMusic] Musixmatch indisponible :', error)
    return null
  }
}

// ---------------------------------------------------------------------------
// Stockage local : paroles manuelles + cache des résultats
// ---------------------------------------------------------------------------

let storeCache: LyricsStoreFile | null = null

function storeFile(): string {
  return join(app.getPath('userData'), 'lyrics.json')
}

function sanitizeResult(value: unknown): LyricsResult | null {
  if (!value || typeof value !== 'object') return null
  const candidate = value as Partial<LyricsResult>
  const sources: LyricsResult['source'][] = ['manual', 'embedded', 'lrclib', 'musixmatch', 'none']
  if (!candidate.source || !sources.includes(candidate.source)) return null
  const lines: LyricsLine[] = Array.isArray(candidate.lines)
    ? candidate.lines
        .filter((line): line is LyricsLine => Boolean(line) && typeof line.text === 'string')
        .map((line) => ({
          time: typeof line.time === 'number' && Number.isFinite(line.time) ? line.time : null,
          text: line.text
        }))
    : []
  return {
    source: candidate.source,
    synced: Boolean(candidate.synced),
    lines,
    ...(candidate.instrumental ? { instrumental: true } : {}),
    ...(typeof candidate.message === 'string' ? { message: candidate.message } : {})
  }
}

async function loadStore(): Promise<LyricsStoreFile> {
  if (storeCache) return storeCache
  try {
    const raw = await fs.readFile(storeFile(), 'utf8')
    const parsed = JSON.parse(raw) as { manual?: unknown; cache?: unknown }
    const manual: Record<string, string> = {}
    if (parsed.manual && typeof parsed.manual === 'object') {
      for (const [key, value] of Object.entries(parsed.manual as Record<string, unknown>)) {
        if (typeof value === 'string' && value.trim()) manual[key] = value
      }
    }
    const cache: Record<string, StoredCacheEntry> = {}
    if (parsed.cache && typeof parsed.cache === 'object') {
      for (const [key, value] of Object.entries(parsed.cache as Record<string, unknown>)) {
        const entry = value as Partial<StoredCacheEntry> | null
        const result = sanitizeResult(entry?.result)
        if (result) {
          cache[key] = {
            result,
            updatedAt: typeof entry?.updatedAt === 'number' ? entry.updatedAt : Date.now()
          }
        }
      }
    }
    storeCache = { manual, cache }
  } catch (error) {
    const code = (error as NodeJS.ErrnoException)?.code
    if (code !== 'ENOENT') console.warn('[JetMusic] Fichier de paroles illisible :', error)
    storeCache = { manual: {}, cache: {} }
  }
  return storeCache
}

async function saveStore(store: LyricsStoreFile): Promise<void> {
  storeCache = store
  try {
    const file = storeFile()
    await fs.mkdir(dirname(file), { recursive: true })
    await fs.writeFile(file, JSON.stringify(store, null, 2), 'utf8')
  } catch (error) {
    console.warn('[JetMusic] Enregistrement des paroles impossible :', error)
  }
}

// ---------------------------------------------------------------------------
// Résolution complète pour un morceau
// ---------------------------------------------------------------------------

async function resolveLyrics(track: Track, refresh = false): Promise<LyricsResult> {
  const store = await loadStore()

  const manual = store.manual[track.id]
  if (manual && manual.trim()) {
    const parsed = parseLyricsText(manual)
    return { source: 'manual', synced: parsed.synced, lines: parsed.lines, raw: manual }
  }

  if (!refresh) {
    const cached = store.cache[track.id]
    if (cached) return cached.result
  } else {
    delete store.cache[track.id]
  }

  const embedded = await readEmbeddedLyrics(track.path)
  if (embedded?.synced && embedded.lines.length > 0) {
    const result: LyricsResult = { source: 'embedded', synced: true, lines: embedded.lines }
    store.cache[track.id] = { result, updatedAt: Date.now() }
    await saveStore(store)
    return result
  }

  const lrclib = await searchLrclib(track)
  let online: LyricsResult | null = lrclib
  if (!online?.synced) {
    const musixmatch = await searchMusixmatch(track)
    if (musixmatch?.synced) online = musixmatch
    else if (!online && musixmatch) online = musixmatch
  }

  if (online?.synced) {
    const result: LyricsResult = { ...online, source: online.source, synced: true }
    store.cache[track.id] = { result, updatedAt: Date.now() }
    await saveStore(store)
    return result
  }

  // Paroles intégrées statiques : on les conserve si la recherche n'a rien de synchronisé.
  if (embedded && embedded.lines.length > 0) {
    const result: LyricsResult = { source: 'embedded', synced: embedded.synced, lines: embedded.lines }
    store.cache[track.id] = { result, updatedAt: Date.now() }
    await saveStore(store)
    return result
  }

  if (online) {
    const result: LyricsResult = { ...online }
    store.cache[track.id] = { result, updatedAt: Date.now() }
    await saveStore(store)
    return result
  }

  const store2 = await loadStore()
  delete store2.cache[track.id]
  await saveStore(store2)
  return emptyLyrics()
}

export async function getLyricsForTrack(trackId: string, refresh = false): Promise<LyricsResult> {
  if (typeof trackId !== 'string' || !trackId) return emptyLyrics()
  try {
    const library = await loadLibrary()
    const track = library.tracks.find((item) => item.id === trackId)
    if (!track) return emptyLyrics('Morceau introuvable dans la bibliothèque.')
    return await resolveLyrics(track, refresh)
  } catch (error) {
    console.error('[JetMusic] getLyricsForTrack', error)
    return emptyLyrics('Impossible de charger les paroles de ce morceau.')
  }
}

export async function saveManualLyrics(trackId: string, text: string): Promise<LyricsResult> {
  if (typeof trackId !== 'string' || !trackId) return emptyLyrics()
  const content = typeof text === 'string' ? text : ''
  if (!content.trim()) return clearManualLyrics(trackId)
  const store = await loadStore()
  store.manual[trackId] = content
  delete store.cache[trackId]
  await saveStore(store)
  const parsed = parseLyricsText(content)
  return { source: 'manual', synced: parsed.synced, lines: parsed.lines, raw: content }
}

export async function clearManualLyrics(trackId: string): Promise<LyricsResult> {
  if (typeof trackId !== 'string' || !trackId) return emptyLyrics()
  const store = await loadStore()
  delete store.manual[trackId]
  delete store.cache[trackId]
  await saveStore(store)
  return getLyricsForTrack(trackId, false)
}

/** Oublie les paroles manuelles et le cache des morceaux supprimés de la bibliothèque. */
export async function pruneLyricsForTracks(trackIds: string[]): Promise<void> {
  const ids = new Set(trackIds.filter((id) => typeof id === 'string' && id))
  if (ids.size === 0) return
  try {
    const store = await loadStore()
    let changed = false
    for (const id of ids) {
      if (id in store.manual) {
        delete store.manual[id]
        changed = true
      }
      if (id in store.cache) {
        delete store.cache[id]
        changed = true
      }
    }
    if (changed) await saveStore(store)
  } catch (error) {
    console.warn('[JetMusic] Nettoyage des paroles impossible :', error)
  }
}
