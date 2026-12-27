import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from 'react'
import type { AddResult, LibrarySort, PinState, Playlist, RepeatMode, ThemeMode, Track } from '../../../shared/types'
import { audioUrl, coverUrl, shuffleArray } from '../lib/format'

export type View = 'now' | 'library' | 'favorites' | 'queue' | 'playlists'
export type ToastSeverity = 'success' | 'info' | 'error'

export interface ToastMessage {
  id: number
  message: string
  severity: ToastSeverity
}

interface PlayerContextValue {
  // Bibliothèque
  tracks: Track[]
  folders: string[]
  libraryLoaded: boolean
  adding: boolean
  addFolder: () => Promise<void>
  addPaths: (paths: string[]) => Promise<void>

  // Lecture
  currentTrack: Track | null
  isPlaying: boolean
  currentTime: number
  duration: number
  volume: number
  muted: boolean
  shuffle: boolean
  repeat: RepeatMode
  togglePlay: () => void
  /** Lit un morceau ; `queue` permet de limiter la file (playlist, favoris, recherche…). */
  playTrack: (id: string, queue?: string[]) => void
  /** Relance un morceau depuis le début avec une file optionnelle. */
  playFromStart: (track: Track, queue?: string[]) => void
  next: () => void
  previous: () => void
  seek: (time: number) => void
  /** Avance ou recule de `delta` secondes par rapport à la position courante. */
  seekBy: (delta: number) => void
  setVolume: (value: number) => void
  toggleMute: () => void
  toggleShuffle: () => void
  cycleRepeat: () => void

  // File d'attente
  /** File d'attente explicite (identifiants ordonnés) ; vide = ordre de la bibliothèque. */
  queue: string[]
  addToQueue: (id: string) => void
  /** Insère le morceau juste après le morceau en cours. */
  playNext: (id: string) => void
  removeFromQueue: (id: string) => void
  moveInQueue: (fromIndex: number, toIndex: number) => void
  clearQueue: () => void
  fillQueueFromLibrary: () => void

  // Paroles
  lyricsOpen: boolean
  toggleLyrics: () => void
  setLyricsOpen: (open: boolean) => void

  // Favoris
  favorites: string[]
  isFavorite: (id: string) => boolean
  toggleFavorite: (id: string) => void

  // Playlists
  playlists: Playlist[]
  activePlaylistId: string | null
  createPlaylist: (name: string, trackIds?: string[]) => string | null
  renamePlaylist: (id: string, name: string) => boolean
  deletePlaylist: (id: string) => void
  addTracksToPlaylist: (playlistId: string, trackIds: string[]) => number
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void
  openPlaylist: (id: string | null) => void

  // Interface
  view: View
  setView: (view: View) => void
  /** Critère de tri de la bibliothèque (titre A→Z par défaut). */
  librarySort: LibrarySort
  setLibrarySort: (sort: LibrarySort) => void
  themeMode: ThemeMode
  toggleTheme: () => void
  toast: ToastMessage | null
  dismissToast: () => void
  notify: (message: string, severity?: ToastSeverity) => void
}

interface StoredState {
  volume?: number
  muted?: boolean
  shuffle?: boolean
  repeat?: RepeatMode
  favorites?: string[]
  theme?: ThemeMode
  currentId?: string | null
  position?: number
  playlists?: Playlist[]
  queue?: string[]
  librarySort?: LibrarySort
}

const STORAGE_KEY = 'jetmusic:state:v1'
const REPEAT_ORDER: RepeatMode[] = ['off', 'all', 'one']
const LIBRARY_SORTS: LibrarySort[] = ['title', 'artist', 'album', 'duration', 'added']

function sanitizeLibrarySort(value: unknown): LibrarySort {
  return typeof value === 'string' && LIBRARY_SORTS.includes(value as LibrarySort)
    ? (value as LibrarySort)
    : 'title'
}

function readStoredState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? (parsed as StoredState) : {}
  } catch {
    return {}
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function sameIdOrder(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false
  }
  return true
}

function sanitizePlaylists(value: unknown): Playlist[] {
  if (!Array.isArray(value)) return []
  const seenIds = new Set<string>()
  const result: Playlist[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const candidate = item as Partial<Playlist>
    if (typeof candidate.id !== 'string' || typeof candidate.name !== 'string') continue
    const name = candidate.name.trim().slice(0, 80)
    if (!candidate.id || !name || seenIds.has(candidate.id)) continue
    seenIds.add(candidate.id)
    const trackIds = Array.isArray(candidate.trackIds)
      ? [...new Set(candidate.trackIds.filter((id): id is string => typeof id === 'string'))]
      : []
    result.push({
      id: candidate.id,
      name,
      trackIds,
      createdAt:
        typeof candidate.createdAt === 'number' && Number.isFinite(candidate.createdAt)
          ? candidate.createdAt
          : Date.now()
    })
  }
  return result
}

function makePlaylistId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `pl_${crypto.randomUUID()}`
    }
  } catch {
    // crypto.randomUUID indisponible : repli ci-dessous.
  }
  return `pl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}

const PlayerContext = createContext<PlayerContextValue | null>(null)

export function PlayerProvider({ children }: { children: ReactNode }): React.JSX.Element {
  // --- État persistant (initialisé depuis localStorage) ---
  const initialRef = useRef<StoredState | null>(null)
  if (initialRef.current === null) initialRef.current = readStoredState()
  const initial = initialRef.current

  const [volume, setVolumeState] = useState<number>(() => clamp(initial.volume ?? 0.8, 0, 1))
  const [muted, setMutedState] = useState<boolean>(() => Boolean(initial.muted))
  const [shuffle, setShuffle] = useState<boolean>(() => Boolean(initial.shuffle))
  const [repeat, setRepeat] = useState<RepeatMode>(() =>
    initial.repeat && REPEAT_ORDER.includes(initial.repeat) ? initial.repeat : 'off'
  )
  const [favorites, setFavorites] = useState<string[]>(() =>
    Array.isArray(initial.favorites) ? initial.favorites.filter((id) => typeof id === 'string') : []
  )
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => (initial.theme === 'light' ? 'light' : 'dark'))
  const [playlists, setPlaylists] = useState<Playlist[]>(() => sanitizePlaylists(initial.playlists))
  const [queue, setQueueState] = useState<string[]>(() =>
    Array.isArray(initial.queue) ? initial.queue.filter((id) => typeof id === 'string') : []
  )
  const [librarySort, setLibrarySortState] = useState<LibrarySort>(() => sanitizeLibrarySort(initial.librarySort))

  // --- Bibliothèque ---
  const [tracks, setTracks] = useState<Track[]>([])
  const [folders, setFolders] = useState<string[]>([])
  const [libraryLoaded, setLibraryLoaded] = useState(false)
  const [adding, setAdding] = useState(false)

  // --- Lecture ---
  const [currentId, setCurrentId] = useState<string | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  // --- Interface ---
  const [view, setViewState] = useState<View>('now')
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null)
  const [lyricsOpen, setLyricsOpenState] = useState(false)
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const toastIdRef = useRef(0)

  // --- Refs (valeurs fraîches pour les callbacks audio) ---
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const tracksRef = useRef<Track[]>(tracks)
  const currentIdRef = useRef<string | null>(currentId)
  const volumeRef = useRef(volume)
  const mutedRef = useRef(muted)
  const shuffleRef = useRef(shuffle)
  const repeatRef = useRef(repeat)
  const durationRef = useRef(duration)
  const pendingSeekRef = useRef<number | null>(null)
  /** File de lecture explicite ; vide = ordre de toute la bibliothèque. */
  const queueRef = useRef<string[]>(queue)
  const lyricsOpenRef = useRef(lyricsOpen)
  const shuffleQueueRef = useRef<string[]>([])
  const persistRef = useRef<() => void>(() => undefined)
  const hydratedRef = useRef(false)
  const handlersRef = useRef({
    onEnded: (): void => undefined,
    onError: (): void => undefined
  })

  // Synchronisation des refs à chaque rendu.
  tracksRef.current = tracks
  currentIdRef.current = currentId
  volumeRef.current = volume
  mutedRef.current = muted
  shuffleRef.current = shuffle
  repeatRef.current = repeat
  durationRef.current = duration
  queueRef.current = queue
  lyricsOpenRef.current = lyricsOpen

  const notify = useCallback((message: string, severity: ToastSeverity = 'info') => {
    toastIdRef.current += 1
    setToast({ id: toastIdRef.current, message, severity })
  }, [])

  const dismissToast = useCallback(() => setToast(null), [])

  /** Remplace la file explicite en filtrant les identifiants inconnus et les doublons. */
  const updateQueue = useCallback((updater: (previous: string[]) => string[]) => {
    const known = new Set(tracksRef.current.map((track) => track.id))
    const raw = updater(queueRef.current)
    const seen = new Set<string>()
    const next: string[] = []
    for (const id of raw) {
      if (!known.has(id) || seen.has(id)) continue
      seen.add(id)
      next.push(id)
    }
    queueRef.current = next
    setQueueState(next)
    shuffleQueueRef.current = []
  }, [])

  /** Identifiants de la file active (file explicite, sinon toute la bibliothèque). */
  const getQueueIds = useCallback((): string[] => {
    const list = tracksRef.current
    const known = new Set(list.map((track) => track.id))
    const explicit = queueRef.current.filter((id) => known.has(id))
    if (explicit.length > 0) return explicit
    return list.map((track) => track.id)
  }, [])

  // --- File d'attente ---
  const addToQueue = useCallback(
    (id: string) => {
      const track = tracksRef.current.find((item) => item.id === id)
      if (!track) return
      if (queueRef.current.includes(id)) {
        notify(`« ${track.title} » est déjà dans la file d’attente.`, 'info')
        return
      }
      updateQueue((previous) => [...previous, id])
      notify(`« ${track.title} » ajouté à la file d’attente.`, 'success')
    },
    [notify, updateQueue]
  )

  const playNext = useCallback(
    (id: string) => {
      const track = tracksRef.current.find((item) => item.id === id)
      if (!track) return
      updateQueue((previous) => {
        const base = previous.filter((item) => item !== id)
        const current = currentIdRef.current
        const index = current ? base.indexOf(current) : -1
        if (index === -1) base.unshift(id)
        else base.splice(index + 1, 0, id)
        return base
      })
      notify(`« ${track.title} » sera lu juste après.`, 'success')
    },
    [notify, updateQueue]
  )

  const removeFromQueue = useCallback(
    (id: string) => {
      if (!queueRef.current.includes(id)) return
      const track = tracksRef.current.find((item) => item.id === id)
      updateQueue((previous) => previous.filter((item) => item !== id))
      if (track) notify(`« ${track.title} » retiré de la file d’attente.`, 'info')
    },
    [notify, updateQueue]
  )

  const moveInQueue = useCallback(
    (fromIndex: number, toIndex: number) => {
      updateQueue((previous) => {
        if (
          fromIndex === toIndex ||
          fromIndex < 0 ||
          toIndex < 0 ||
          fromIndex >= previous.length ||
          toIndex >= previous.length
        ) {
          return previous
        }
        const next = [...previous]
        const [moved] = next.splice(fromIndex, 1)
        next.splice(toIndex, 0, moved)
        return next
      })
    },
    [updateQueue]
  )

  const clearQueue = useCallback(() => {
    if (queueRef.current.length === 0) return
    updateQueue(() => [])
    notify('File d’attente vidée.', 'info')
  }, [notify, updateQueue])

  const fillQueueFromLibrary = useCallback(() => {
    if (tracksRef.current.length === 0) return
    updateQueue(() => tracksRef.current.map((track) => track.id))
    notify('Toute la bibliothèque est dans la file d’attente.', 'success')
  }, [notify, updateQueue])

  // --- Paroles ---
  const toggleLyrics = useCallback(() => {
    const next = !lyricsOpenRef.current
    lyricsOpenRef.current = next
    setLyricsOpenState(next)
    if (next) {
      setViewState('now')
      setActivePlaylistId(null)
    }
  }, [])

  const setLyricsOpen = useCallback((open: boolean) => {
    lyricsOpenRef.current = open
    setLyricsOpenState(open)
    if (open) {
      setViewState('now')
      setActivePlaylistId(null)
    }
  }, [])

  // --- Chargement d'une piste dans l'élément audio ---
  const loadTrack = useCallback((track: Track, autoplay: boolean, startAt = 0) => {
    const audio = audioRef.current
    if (!audio) return
    currentIdRef.current = track.id
    setCurrentId(track.id)
    pendingSeekRef.current = startAt > 0 ? startAt : null
    setCurrentTime(startAt)
    setDuration(track.duration || 0)
    durationRef.current = track.duration || 0
    audio.src = audioUrl(track.path)
    audio.load()
    if (autoplay) {
      audio.play().catch((error: unknown) => {
        console.warn('[JetMusic] Lecture impossible :', error)
      })
    }
  }, [])

  const togglePlay = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    if (!currentIdRef.current) {
      const firstId = queueRef.current[0] ?? tracksRef.current[0]?.id
      const first = firstId ? tracksRef.current.find((track) => track.id === firstId) : undefined
      if (first) {
        shuffleQueueRef.current = []
        loadTrack(first, true)
      }
      return
    }
    if (audio.paused) {
      audio.play().catch((error: unknown) => {
        console.warn('[JetMusic] Lecture impossible :', error)
      })
    } else {
      audio.pause()
    }
  }, [loadTrack])

  const playTrack = useCallback(
    (id: string, queue?: string[]) => {
      const audio = audioRef.current
      if (!audio) return
      if (currentIdRef.current === id) {
        if (audio.paused) {
          audio.play().catch((error: unknown) => {
            console.warn('[JetMusic] Lecture impossible :', error)
          })
        } else {
          audio.pause()
        }
        return
      }
      const track = tracksRef.current.find((item) => item.id === id)
      if (!track) return
      // Sans file explicite passée, la file d'attente en cours est conservée.
      if (queue) updateQueue(() => queue)
      else shuffleQueueRef.current = []
      loadTrack(track, true)
    },
    [loadTrack, updateQueue]
  )

  const playFromStart = useCallback(
    (track: Track, queue?: string[]) => {
      const audio = audioRef.current
      if (!audio) return
      if (queue) updateQueue(() => queue)
      else shuffleQueueRef.current = []
      if (currentIdRef.current === track.id) {
        audio.currentTime = 0
        setCurrentTime(0)
        audio.play().catch((error: unknown) => {
          console.warn('[JetMusic] Lecture impossible :', error)
        })
        return
      }
      loadTrack(track, true)
    },
    [loadTrack, updateQueue]
  )

  const pickNextId = useCallback(
    (auto: boolean): string | null => {
      const list = tracksRef.current
      if (!list.length) return null
      const ids = getQueueIds()
      if (!ids.length) return null
      const current = currentIdRef.current

      if (shuffleRef.current) {
        if (shuffleQueueRef.current.length === 0) {
          if (auto && repeatRef.current === 'off') return null
          shuffleQueueRef.current = shuffleArray(ids)
        }
        let nextId = shuffleQueueRef.current.shift() ?? null
        // En fin de cycle, on évite de rejouer immédiatement le morceau courant.
        if (nextId && nextId === current && ids.length > 1) {
          shuffleQueueRef.current.push(nextId)
          nextId = shuffleQueueRef.current.shift() ?? nextId
        }
        return nextId
      }

      const index = ids.findIndex((id) => id === current)
      if (index === -1) return ids[0]
      if (index + 1 < ids.length) return ids[index + 1]
      // Fin de file : on boucle si répétition "tout" ou si l'utilisateur clique sur Suivant.
      if (!auto || repeatRef.current === 'all') return ids[0]
      return null
    },
    [getQueueIds]
  )

  const nextInternal = useCallback(
    (auto: boolean) => {
      const audio = audioRef.current
      if (!audio) return
      const current = currentIdRef.current

      if (auto && repeatRef.current === 'one' && current) {
        audio.currentTime = 0
        setCurrentTime(0)
        audio.play().catch(() => undefined)
        return
      }

      const nextId = pickNextId(auto)
      if (!nextId) {
        setIsPlaying(false)
        return
      }
      if (nextId === current) {
        audio.currentTime = 0
        setCurrentTime(0)
        audio.play().catch(() => undefined)
        return
      }
      const track = tracksRef.current.find((item) => item.id === nextId)
      if (track) loadTrack(track, true)
    },
    [loadTrack, pickNextId]
  )

  const next = useCallback(() => nextInternal(false), [nextInternal])

  const previous = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    if (!currentIdRef.current) return
    if (audio.currentTime > 3) {
      audio.currentTime = 0
      setCurrentTime(0)
      return
    }
    const list = tracksRef.current
    if (!list.length) return
    const ids = getQueueIds()
    if (!ids.length) return
    const current = currentIdRef.current

    if (shuffleRef.current) {
      const candidates = ids.filter((id) => id !== current)
      const pickId = candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)] : ids[0]
      const pick = list.find((track) => track.id === pickId)
      if (pick) loadTrack(pick, true)
      return
    }

    const index = ids.findIndex((id) => id === current)
    const previousIndex = index <= 0 ? ids.length - 1 : index - 1
    const track = list.find((item) => item.id === ids[previousIndex])
    if (track) loadTrack(track, true)
  }, [getQueueIds, loadTrack])

  const seek = useCallback((time: number) => {
    const audio = audioRef.current
    if (!audio || !currentIdRef.current) return
    const audioDuration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0
    const max = durationRef.current || audioDuration
    const clamped = max > 0 ? clamp(time, 0, max) : Math.max(0, time)
    try {
      audio.currentTime = clamped
      setCurrentTime(clamped)
    } catch {
      // Position non encore accessible (métadonnées en cours de chargement).
    }
  }, [])

  const seekBy = useCallback(
    (delta: number) => {
      const audio = audioRef.current
      if (!audio || !currentIdRef.current) return
      const base = Number.isFinite(audio.currentTime) ? audio.currentTime : 0
      seek(base + delta)
    },
    [seek]
  )

  const setVolume = useCallback((value: number) => {
    const clamped = clamp(value, 0, 1)
    const audio = audioRef.current
    if (audio) {
      audio.volume = clamped
      if (clamped > 0 && audio.muted) audio.muted = false
    }
    if (clamped > 0) setMutedState(false)
    setVolumeState(clamped)
  }, [])

  const toggleMute = useCallback(() => {
    const nextMuted = !mutedRef.current
    mutedRef.current = nextMuted
    const audio = audioRef.current
    if (audio) audio.muted = nextMuted
    setMutedState(nextMuted)
  }, [])

  const toggleShuffle = useCallback(() => {
    const nextShuffle = !shuffleRef.current
    shuffleRef.current = nextShuffle
    shuffleQueueRef.current = nextShuffle
      ? shuffleArray(getQueueIds().filter((id) => id !== currentIdRef.current))
      : []
    setShuffle(nextShuffle)
  }, [getQueueIds])

  const cycleRepeat = useCallback(() => {
    const nextMode = REPEAT_ORDER[(REPEAT_ORDER.indexOf(repeatRef.current) + 1) % REPEAT_ORDER.length]
    repeatRef.current = nextMode
    setRepeat(nextMode)
  }, [])

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((previous) =>
      previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]
    )
  }, [])

  const isFavorite = useCallback((id: string) => favorites.includes(id), [favorites])

  // --- Playlists ---
  const createPlaylist = useCallback(
    (name: string, trackIds: string[] = []): string | null => {
      const trimmed = name.trim().slice(0, 80)
      if (!trimmed) {
        notify('Donnez un nom à votre playlist.', 'error')
        return null
      }
      if (playlists.some((playlist) => playlist.name.toLocaleLowerCase('fr-FR') === trimmed.toLocaleLowerCase('fr-FR'))) {
        notify(`Une playlist « ${trimmed} » existe déjà.`, 'error')
        return null
      }
      const known = new Set(tracksRef.current.map((track) => track.id))
      const cleanIds = [...new Set(trackIds)].filter((id) => known.has(id))
      const id = makePlaylistId()
      const createdAt = Date.now()
      setPlaylists((previous) => [...previous, { id, name: trimmed, trackIds: cleanIds, createdAt }])
      notify(
        cleanIds.length > 0
          ? `Playlist « ${trimmed} » créée avec ${cleanIds.length} morceau${cleanIds.length > 1 ? 'x' : ''}`
          : `Playlist « ${trimmed} » créée`,
        'success'
      )
      return id
    },
    [notify, playlists]
  )

  const renamePlaylist = useCallback(
    (id: string, name: string): boolean => {
      const trimmed = name.trim().slice(0, 80)
      if (!trimmed) {
        notify('Le nom de la playlist ne peut pas être vide.', 'error')
        return false
      }
      const current = playlists.find((playlist) => playlist.id === id)
      if (!current) return false
      if (
        playlists.some(
          (playlist) =>
            playlist.id !== id &&
            playlist.name.toLocaleLowerCase('fr-FR') === trimmed.toLocaleLowerCase('fr-FR')
        )
      ) {
        notify(`Une playlist « ${trimmed} » existe déjà.`, 'error')
        return false
      }
      if (current.name === trimmed) return true
      setPlaylists((previous) =>
        previous.map((playlist) => (playlist.id === id ? { ...playlist, name: trimmed } : playlist))
      )
      notify('Playlist renommée.', 'success')
      return true
    },
    [notify, playlists]
  )

  const deletePlaylist = useCallback(
    (id: string) => {
      const target = playlists.find((playlist) => playlist.id === id)
      if (!target) return
      setPlaylists((previous) => previous.filter((playlist) => playlist.id !== id))
      setActivePlaylistId((previous) => (previous === id ? null : previous))
      notify(`Playlist « ${target.name} » supprimée.`, 'info')
    },
    [notify, playlists]
  )

  const addTracksToPlaylist = useCallback(
    (playlistId: string, trackIds: string[]): number => {
      const target = playlists.find((playlist) => playlist.id === playlistId)
      if (!target) return 0
      const known = new Set(tracksRef.current.map((track) => track.id))
      const existing = new Set(target.trackIds)
      const toAdd = [...new Set(trackIds)].filter((id) => known.has(id) && !existing.has(id))
      if (toAdd.length === 0) {
        notify('Tous les morceaux sélectionnés sont déjà dans la playlist.', 'info')
        return 0
      }
      setPlaylists((previous) =>
        previous.map((playlist) =>
          playlist.id === playlistId
            ? { ...playlist, trackIds: [...playlist.trackIds, ...toAdd] }
            : playlist
        )
      )
      notify(
        toAdd.length > 1
          ? `${toAdd.length} morceaux ajoutés à « ${target.name} »`
          : `1 morceau ajouté à « ${target.name} »`,
        'success'
      )
      return toAdd.length
    },
    [notify, playlists]
  )

  const removeTrackFromPlaylist = useCallback((playlistId: string, trackId: string) => {
    setPlaylists((previous) =>
      previous.map((playlist) =>
        playlist.id === playlistId
          ? { ...playlist, trackIds: playlist.trackIds.filter((id) => id !== trackId) }
          : playlist
      )
    )
  }, [])

  const openPlaylist = useCallback((id: string | null) => {
    setActivePlaylistId(id)
    setViewState('playlists')
  }, [])

  const setView = useCallback((next: View) => {
    setViewState(next)
    setActivePlaylistId(null)
  }, [])

  const setLibrarySort = useCallback((sort: LibrarySort) => {
    setLibrarySortState(sanitizeLibrarySort(sort))
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeMode((previous) => (previous === 'dark' ? 'light' : 'dark'))
  }, [])

  // --- Ajout de musique ---
  const applyLibraryResult = useCallback(
    (result: AddResult) => {
      const previousIds = tracksRef.current.map((track) => track.id)
      // Une file vide fonctionne en repli sur l'ordre de la bibliothèque : on la laisse vide.
      // Une file qui reflétait exactement la bibliothèque suit les nouveaux morceaux.
      const followLibrary =
        queueRef.current.length > 0 && sameIdOrder(queueRef.current, previousIds)
      tracksRef.current = result.library.tracks
      setTracks(result.library.tracks)
      setFolders(result.library.folders)
      if (followLibrary) {
        updateQueue(() => result.library.tracks.map((track) => track.id))
      } else {
        updateQueue((previous) => previous)
      }
      if (result.added > 0) {
        notify(
          result.added > 1
            ? `${result.added} morceaux ajoutés à la bibliothèque`
            : '1 morceau ajouté à la bibliothèque',
          'success'
        )
      } else {
        notify('Aucun nouveau morceau trouvé.', 'info')
      }
      if (currentIdRef.current === null && result.library.tracks.length > 0) {
        shuffleQueueRef.current = []
        loadTrack(result.library.tracks[0], false, 0)
      }
    },
    [loadTrack, notify, updateQueue]
  )

  const addPaths = useCallback(
    async (paths: string[]) => {
      const clean = paths.filter((item) => typeof item === 'string' && item.length > 0)
      if (!clean.length) return
      setAdding(true)
      try {
        const result = await window.api.addPaths(clean)
        applyLibraryResult(result)
      } catch (error) {
        console.error('[JetMusic] addPaths', error)
        notify("Impossible d'analyser les fichiers sélectionnés.", 'error')
      } finally {
        setAdding(false)
      }
    },
    [applyLibraryResult, notify]
  )

  const addFolder = useCallback(async () => {
    setAdding(true)
    try {
      const result = await window.api.addFolder()
      if (result) applyLibraryResult(result)
    } catch (error) {
      console.error('[JetMusic] addFolder', error)
      notify("Impossible d'analyser le dossier sélectionné.", 'error')
    } finally {
      setAdding(false)
    }
  }, [applyLibraryResult, notify])

  // --- Événements audio (branchés une seule fois) ---
  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'metadata'
    audio.volume = volumeRef.current
    audio.muted = mutedRef.current
    audioRef.current = audio

    const onTimeUpdate = (): void => {
      setCurrentTime(audio.currentTime)
    }

    const onLoadedMetadata = (): void => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        durationRef.current = audio.duration
        setDuration(audio.duration)
      }
      const pending = pendingSeekRef.current
      if (pending != null) {
        pendingSeekRef.current = null
        if (pending > 0) {
          const maxDuration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : pending
          const target = Math.max(0, Math.min(pending, maxDuration - 0.05))
          if (target > 0) {
            audio.currentTime = target
            setCurrentTime(target)
          }
        }
      }
    }

    const onDurationChange = (): void => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        durationRef.current = audio.duration
        setDuration(audio.duration)
      }
    }

    const onEnded = (): void => handlersRef.current.onEnded()
    const onPlay = (): void => setIsPlaying(true)
    const onPause = (): void => {
      setIsPlaying(false)
      persistRef.current()
    }
    const onError = (): void => {
      if (audio.error && audio.error.code !== 1) handlersRef.current.onError()
    }

    audio.addEventListener('timeupdate', onTimeUpdate)
    audio.addEventListener('loadedmetadata', onLoadedMetadata)
    audio.addEventListener('durationchange', onDurationChange)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('error', onError)

    return () => {
      audio.pause()
      audio.removeEventListener('timeupdate', onTimeUpdate)
      audio.removeEventListener('loadedmetadata', onLoadedMetadata)
      audio.removeEventListener('durationchange', onDurationChange)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('error', onError)
      audio.removeAttribute('src')
      audio.load()
      audioRef.current = null
    }
  }, [])

  // --- Chargement initial de la bibliothèque ---
  useEffect(() => {
    let cancelled = false
    window.api
      .getLibrary()
      .then((library) => {
        if (cancelled) return
        tracksRef.current = library.tracks
        setTracks(library.tracks)
        setFolders(library.folders)
        setLibraryLoaded(true)
        const saved = initialRef.current ?? {}
        const knownIds = new Set(library.tracks.map((track) => track.id))
        // File absente (première migration v2 → v3) : vide, donc repli sur l'ordre de la bibliothèque.
        const restoredQueue = Array.isArray(saved.queue)
          ? saved.queue.filter((id): id is string => typeof id === 'string' && knownIds.has(id))
          : []
        queueRef.current = restoredQueue
        setQueueState(restoredQueue)
        const resume = saved.currentId ? library.tracks.find((track) => track.id === saved.currentId) : undefined
        const target = resume ?? library.tracks[0]
        if (target) {
          loadTrack(target, false, resume ? Math.max(0, saved.position ?? 0) : 0)
        }
        hydratedRef.current = true
      })
      .catch((error: unknown) => {
        console.error('[JetMusic] getLibrary', error)
        if (!cancelled) {
          setLibraryLoaded(true)
          hydratedRef.current = true
          notify('Impossible de charger la bibliothèque.', 'error')
        }
      })
    return () => {
      cancelled = true
    }
  }, [loadTrack, notify])

  // La file aléatoire est recalculée quand la bibliothèque change.
  useEffect(() => {
    shuffleQueueRef.current = []
  }, [tracks])

  // --- Persistance ---
  persistRef.current = () => {
    try {
      const audio = audioRef.current
      // Tant que les métadonnées du nouveau morceau ne sont pas chargées,
      // c'est la position en attente qui fait foi.
      const position = audio && audio.readyState > 0 ? audio.currentTime : (pendingSeekRef.current ?? currentTime)
      const payload: StoredState = {
        volume,
        muted,
        shuffle,
        repeat,
        favorites,
        theme: themeMode,
        currentId,
        position: Number.isFinite(position) ? position : 0,
        playlists,
        queue,
        librarySort
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // localStorage indisponible : on ignore.
    }
  }

  useEffect(() => {
    if (!hydratedRef.current) return
    persistRef.current()
  }, [volume, muted, shuffle, repeat, favorites, themeMode, currentId, playlists, queue, librarySort])

  useEffect(() => {
    const onBeforeUnload = (): void => persistRef.current()
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [])

  // --- Thème : barre de titre native + color-scheme ---
  useEffect(() => {
    document.documentElement.style.colorScheme = themeMode
    void window.api.setChromeTheme(themeMode)
  }, [themeMode])

  // --- Handlers frais pour les événements audio ---
  handlersRef.current = {
    onEnded: () => nextInternal(true),
    onError: () => {
      const id = currentIdRef.current
      if (!id) return
      const track = tracksRef.current.find((item) => item.id === id)
      notify(`Impossible de lire « ${track?.title ?? 'ce morceau'} »`, 'error')
      setIsPlaying(false)
    }
  }

  // --- Media Session (touches multimédia du système) ---
  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const session = navigator.mediaSession
    try {
      session.setActionHandler('play', () => {
        audioRef.current?.play().catch(() => undefined)
      })
      session.setActionHandler('pause', () => {
        audioRef.current?.pause()
      })
      session.setActionHandler('nexttrack', () => nextInternal(false))
      session.setActionHandler('previoustrack', () => previous())
      session.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') seek(details.seekTime)
      })
      session.setActionHandler('seekforward', () => seek((audioRef.current?.currentTime ?? 0) + 10))
      session.setActionHandler('seekbackward', () => seek((audioRef.current?.currentTime ?? 0) - 10))
    } catch {
      // API Media Session partiellement supportée.
    }
    return () => {
      try {
        for (const action of [
          'play',
          'pause',
          'nexttrack',
          'previoustrack',
          'seekto',
          'seekforward',
          'seekbackward'
        ] as MediaSessionAction[]) {
          session.setActionHandler(action, null)
        }
      } catch {
        // ignoré
      }
    }
  }, [nextInternal, previous, seek])

  const currentTrack = useMemo(
    () => (currentId ? (tracks.find((track) => track.id === currentId) ?? null) : null),
    [currentId, tracks]
  )

  // --- Commandes envoyées depuis la fenêtre « épingle » ---
  useEffect(() => {
    return window.api.onPinCommand((command) => {
      if (command === 'toggle-play') togglePlay()
      else if (command === 'next') next()
      else if (command === 'previous') previous()
    })
  }, [next, previous, togglePlay])

  // --- Instantané pour la fenêtre « épingle » ---
  const pinState = useMemo<PinState>(
    () => ({
      track: currentTrack
        ? {
            title: currentTrack.title,
            artist: currentTrack.artist,
            album: currentTrack.album,
            coverFile: currentTrack.coverFile
          }
        : null,
      isPlaying,
      currentTime,
      duration,
      volume,
      muted,
      theme: themeMode
    }),
    [currentTrack, isPlaying, currentTime, duration, volume, muted, themeMode]
  )

  useEffect(() => {
    window.api.updatePinState(pinState)
  }, [pinState])

  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const session = navigator.mediaSession
    if (!currentTrack) {
      session.metadata = null
      session.playbackState = 'none'
      return
    }
    session.metadata = new MediaMetadata({
      title: currentTrack.title,
      artist: currentTrack.artist,
      album: currentTrack.album || 'JetMusic',
      artwork: currentTrack.coverFile
        ? [{ src: coverUrl(currentTrack.coverFile), sizes: '512x512' }]
        : []
    })
    session.playbackState = isPlaying ? 'playing' : 'paused'
  }, [currentTrack, isPlaying])

  const value: PlayerContextValue = {
    tracks,
    folders,
    libraryLoaded,
    adding,
    addFolder,
    addPaths,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    muted,
    shuffle,
    repeat,
    togglePlay,
    playTrack,
    playFromStart,
    next,
    previous,
    seek,
    seekBy,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    queue,
    addToQueue,
    playNext,
    removeFromQueue,
    moveInQueue,
    clearQueue,
    fillQueueFromLibrary,
    lyricsOpen,
    toggleLyrics,
    setLyricsOpen,
    favorites,
    isFavorite,
    toggleFavorite,
    playlists,
    activePlaylistId,
    createPlaylist,
    renamePlaylist,
    deletePlaylist,
    addTracksToPlaylist,
    removeTrackFromPlaylist,
    openPlaylist,
    view,
    setView,
    librarySort,
    setLibrarySort,
    themeMode,
    toggleTheme,
    toast,
    dismissToast,
    notify
  }

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>
}

export function usePlayer(): PlayerContextValue {
  const context = useContext(PlayerContext)
  if (!context) throw new Error('usePlayer doit être utilisé dans <PlayerProvider>')
  return context
}
