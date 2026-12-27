import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputBase,
  MenuItem,
  Select,
  Tooltip,
  Typography,
  alpha,
  useTheme
} from '@mui/material'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded'
import FolderOpenRoundedIcon from '@mui/icons-material/FolderOpenRounded'
import LibraryMusicRoundedIcon from '@mui/icons-material/LibraryMusicRounded'
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded'
import SortRoundedIcon from '@mui/icons-material/SortRounded'
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded'
import MyLocationRoundedIcon from '@mui/icons-material/MyLocationRounded'
import { TrackRow } from './TrackRow'
import { usePlayer } from '../state/PlayerContext'
import { formatTotalDuration, pluralize } from '../lib/format'
import { getTonal, type TonalTokens } from '../theme'
import type { LibrarySort, Track } from '../../../shared/types'

type Variant = 'library' | 'favorites'

const LIBRARY_SORT_OPTIONS: { value: LibrarySort; label: string }[] = [
  { value: 'title', label: 'Titre (A→Z)' },
  { value: 'artist', label: 'Artiste (A→Z)' },
  { value: 'album', label: 'Album (A→Z)' },
  { value: 'duration', label: 'Durée (croissante)' },
  { value: 'added', label: 'Ordre d’ajout' }
]

const titleCollator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true })

function compareText(a: string, b: string): number {
  return titleCollator.compare(a, b)
}

function sortTracks(tracks: Track[], sort: LibrarySort): Track[] {
  if (sort === 'added') return [...tracks]
  const list = [...tracks]
  const byTitle = (a: Track, b: Track): number =>
    compareText(a.title, b.title) || compareText(a.artist, b.artist) || compareText(a.fileName, b.fileName)

  switch (sort) {
    case 'artist':
      list.sort(
        (a, b) =>
          compareText(a.artist, b.artist) ||
          compareText(a.album, b.album) ||
          byTitle(a, b)
      )
      break
    case 'album':
      list.sort(
        (a, b) =>
          compareText(a.album || '', b.album || '') ||
          compareText(a.artist, b.artist) ||
          byTitle(a, b)
      )
      break
    case 'duration': {
      const durationOf = (track: Track): number =>
        Number.isFinite(track.duration) && track.duration > 0 ? track.duration : Number.POSITIVE_INFINITY
      list.sort((a, b) => durationOf(a) - durationOf(b) || byTitle(a, b))
      break
    }
    case 'title':
    default:
      list.sort(byTitle)
      break
  }
  return list
}

interface EmptyListProps {
  variant: Variant
  hasQuery: boolean
  t: TonalTokens
}

function EmptyList({ variant, hasQuery, t }: EmptyListProps): React.JSX.Element {
  const { addFolder, adding } = usePlayer()

  const config = hasQuery
    ? {
        icon: <SearchOffRoundedIcon />,
        title: 'Aucun résultat',
        text: 'Essayez avec un autre titre, un autre artiste ou un autre album.'
      }
    : variant === 'library'
      ? {
          icon: <LibraryMusicRoundedIcon />,
          title: 'Votre bibliothèque est vide',
          text: 'Ajoutez un dossier contenant vos fichiers MP3, M4A ou AAC. Vous pouvez aussi les glisser-déposer directement dans la fenêtre.'
        }
      : {
          icon: <FavoriteBorderRoundedIcon />,
          title: 'Aucun favori pour le moment',
          text: 'Cliquez sur le cœur d’un morceau pour le retrouver ici.'
        }

  return (
    <Box
      sx={{
        py: 6,
        px: 3,
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        borderRadius: '24px',
        border: `1px dashed ${alpha(t.text, 0.18)}`,
        bgcolor: alpha(t.surface, 0.5)
      }}
    >
      <Box
        sx={{
          width: 72,
          height: 72,
          borderRadius: '24px',
          bgcolor: t.primaryContainer,
          color: t.onPrimaryContainer,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          mb: 2,
          '& svg': { fontSize: 34 }
        }}
      >
        {config.icon}
      </Box>
      <Typography variant="h6" sx={{ fontWeight: 700 }}>
        {config.title}
      </Typography>
      <Typography variant="body2" sx={{ color: t.textVariant, mt: 0.75, maxWidth: 430, lineHeight: 1.65 }}>
        {config.text}
      </Typography>
      {!hasQuery && variant === 'library' && (
        <Button
          variant="contained"
          disabled={adding}
          onClick={() => void addFolder()}
          startIcon={adding ? <CircularProgress size={18} color="inherit" /> : <FolderOpenRoundedIcon />}
          sx={{ mt: 2.75 }}
        >
          {adding ? 'Analyse en cours…' : 'Ajouter un dossier'}
        </Button>
      )}
    </Box>
  )
}

export function LibraryView({ variant }: { variant: Variant }): React.JSX.Element {
  const {
    tracks,
    favorites,
    currentTrack,
    adding,
    refreshing,
    refreshLibrary,
    playFromStart,
    librarySort,
    setLibrarySort
  } = usePlayer()
  const theme = useTheme()
  const t = getTonal(theme)
  const [query, setQuery] = useState('')
  const [highlightedId, setHighlightedId] = useState<string | null>(null)
  const [scrollTargetId, setScrollTargetId] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const highlightTimerRef = useRef<number | null>(null)

  const favoriteSet = useMemo(() => new Set(favorites), [favorites])
  const source = useMemo(
    () => (variant === 'library' ? tracks : tracks.filter((track) => favoriteSet.has(track.id))),
    [variant, tracks, favoriteSet]
  )
  const sortedSource = useMemo(() => sortTracks(source, librarySort), [source, librarySort])

  const normalizedQuery = query.trim().toLowerCase()
  const visible = useMemo(() => {
    if (!normalizedQuery) return sortedSource
    return sortedSource.filter((track) =>
      [track.title, track.artist, track.album, track.fileName].some((value) =>
        value.toLowerCase().includes(normalizedQuery)
      )
    )
  }, [sortedSource, normalizedQuery])

  const visibleIds = useMemo(() => visible.map((track) => track.id), [visible])

  const totalDuration = useMemo(
    () => visible.reduce((sum, track) => sum + (Number.isFinite(track.duration) ? track.duration : 0), 0),
    [visible]
  )

  // Fait défiler la liste jusqu'au morceau ciblé dès qu'il est visible
  // (après effacement éventuel de la recherche).
  useEffect(() => {
    if (!scrollTargetId) return
    const row = scrollRef.current?.querySelector<HTMLElement>(
      `[data-track-id="${CSS.escape(scrollTargetId)}"]`
    )
    if (!row) return
    row.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setScrollTargetId(null)
  }, [scrollTargetId, visible])

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current)
    }
  }, [])

  const locateCurrentTrack = (): void => {
    if (!currentTrack) return
    if (query) setQuery('')
    setScrollTargetId(currentTrack.id)
    setHighlightedId(currentTrack.id)
    if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current)
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedId(null)
      highlightTimerRef.current = null
    }, 2400)
  }

  const title = variant === 'library' ? 'Bibliothèque' : 'Favoris'
  const overline = variant === 'library' ? 'Votre collection' : 'Vos coups de cœur'
  const roundActionSx = {
    width: 42,
    height: 42,
    bgcolor: t.surface,
    border: `1px solid ${t.outline}`,
    color: t.text,
    '&:hover': {
      bgcolor: alpha(t.primary, 0.12),
      borderColor: alpha(t.primary, 0.5)
    },
    '&.Mui-disabled': {
      color: alpha(t.textVariant, 0.55),
      borderColor: alpha(t.outline, 0.6)
    }
  }

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Box
        data-testid="library-header"
        sx={{
          flexShrink: 0,
          px: { xs: 2.5, md: 4 },
          pt: 3.25,
          pb: 2.5,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 2
        }}
      >
        <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
          <Typography
            variant="overline"
            sx={{ color: t.primary, fontSize: 11, lineHeight: 1.4 }}
          >
            {overline}
          </Typography>
          <Typography variant="h4" sx={{ fontSize: 32, lineHeight: 1.15 }}>
            {title}
          </Typography>
          <Typography variant="body2" sx={{ color: t.textVariant, mt: 0.6 }}>
            {visible.length > 0
              ? `${pluralize(visible.length, 'morceau', 'morceaux')} · ${formatTotalDuration(totalDuration)}`
              : 'Aucun morceau'}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
          <Box sx={{ position: 'relative' }}>
            <SearchRoundedIcon
              sx={{
                position: 'absolute',
                left: 14,
                top: '50%',
                transform: 'translateY(-50%)',
                fontSize: 20,
                color: t.textVariant,
                pointerEvents: 'none'
              }}
            />
            <InputBase
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher…"
              slotProps={{ input: { 'aria-label': 'Rechercher un morceau' } }}
              sx={{
                width: 228,
                height: 42,
                pl: 5.25,
                pr: 4.5,
                borderRadius: '999px',
                bgcolor: t.surface,
                border: `1px solid ${t.outline}`,
                fontSize: 14,
                color: t.text,
                transition: 'border-color 150ms ease',
                '&.Mui-focused': { borderColor: t.primary },
                '& input::placeholder': { color: t.textVariant, opacity: 1 }
              }}
            />
            {query && (
              <IconButton
                size="small"
                aria-label="Effacer la recherche"
                onClick={() => setQuery('')}
                sx={{
                  position: 'absolute',
                  right: 6,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: t.textVariant
                }}
              >
                <CloseRoundedIcon fontSize="small" />
              </IconButton>
            )}
          </Box>
          <Box
            sx={{
              height: 42,
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              pl: 1.5,
              pr: 0.75,
              borderRadius: '999px',
              bgcolor: t.surface,
              border: `1px solid ${t.outline}`
            }}
          >
            <SortRoundedIcon sx={{ fontSize: 19, color: t.textVariant, flexShrink: 0 }} />
            <Select
              value={librarySort}
              onChange={(event) => setLibrarySort(event.target.value as LibrarySort)}
              variant="standard"
              disableUnderline
              SelectDisplayProps={{ 'aria-label': 'Trier les morceaux' }}
              sx={{
                fontSize: 13.5,
                fontWeight: 600,
                color: t.text,
                '& .MuiSelect-select': {
                  py: 0,
                  pl: 0.25,
                  pr: '22px !important',
                  minHeight: 0,
                  display: 'flex',
                  alignItems: 'center',
                  '&:focus': { bgcolor: 'transparent' }
                },
                '& .MuiSelect-icon': {
                  color: t.textVariant,
                  right: 0,
                  fontSize: 20
                }
              }}
            >
              {LIBRARY_SORT_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value} sx={{ fontSize: 13.5 }}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </Box>
          {variant === 'library' && (
            <>
              <Tooltip
                title={
                  currentTrack
                    ? `Aller au morceau en cours : ${currentTrack.title}`
                    : 'Aucun morceau en cours de lecture'
                }
              >
                <span>
                  <IconButton
                    data-testid="locate-current"
                    aria-label="Aller au morceau en cours"
                    disabled={!currentTrack}
                    onClick={locateCurrentTrack}
                    sx={roundActionSx}
                  >
                    <MyLocationRoundedIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title="Rechercher les nouveaux morceaux dans les dossiers ajoutés">
                <span>
                  <IconButton
                    data-testid="refresh-library"
                    aria-label="Actualiser la bibliothèque"
                    disabled={refreshing || adding}
                    onClick={() => void refreshLibrary()}
                    sx={roundActionSx}
                  >
                    {refreshing ? (
                      <CircularProgress size={18} color="inherit" />
                    ) : (
                      <RefreshRoundedIcon fontSize="small" />
                    )}
                  </IconButton>
                </span>
              </Tooltip>
            </>
          )}
          <Button
            variant="contained"
            disabled={!visible.length}
            onClick={() => {
              const first = visible[0]
              if (first) playFromStart(first, visibleIds)
            }}
            startIcon={<PlayArrowRoundedIcon />}
            sx={{ height: 42 }}
          >
            Tout lire
          </Button>
        </Box>
      </Box>

      <Box
        ref={scrollRef}
        data-testid="library-scroll"
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          px: { xs: 2.5, md: 4 },
          pb: 3.25
        }}
      >
        {visible.length > 0 ? (
          <Box
            sx={{
              borderRadius: '24px',
              bgcolor: alpha(t.surface, 0.88),
              border: `1px solid ${t.outline}`,
              overflow: 'hidden'
            }}
          >
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
              {visible.map((track, index) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  index={index}
                  queue={visibleIds}
                  highlighted={highlightedId === track.id}
                />
              ))}
            </Box>
          </Box>
        ) : (
          <EmptyList variant={variant} hasQuery={Boolean(normalizedQuery)} t={t} />
        )}
      </Box>
    </Box>
  )
}
