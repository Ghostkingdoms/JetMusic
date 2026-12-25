import { useMemo, useState } from 'react'
import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputBase,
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
import { TrackRow } from './TrackRow'
import { usePlayer } from '../state/PlayerContext'
import { formatTotalDuration, pluralize } from '../lib/format'
import { getTonal, type TonalTokens } from '../theme'

type Variant = 'library' | 'favorites'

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
  const { tracks, favorites, playFromStart } = usePlayer()
  const theme = useTheme()
  const t = getTonal(theme)
  const [query, setQuery] = useState('')

  const favoriteSet = useMemo(() => new Set(favorites), [favorites])
  const source = useMemo(
    () => (variant === 'library' ? tracks : tracks.filter((track) => favoriteSet.has(track.id))),
    [variant, tracks, favoriteSet]
  )

  const normalizedQuery = query.trim().toLowerCase()
  const visible = useMemo(() => {
    if (!normalizedQuery) return source
    return source.filter((track) =>
      [track.title, track.artist, track.album, track.fileName].some((value) =>
        value.toLowerCase().includes(normalizedQuery)
      )
    )
  }, [source, normalizedQuery])

  const visibleIds = useMemo(() => visible.map((track) => track.id), [visible])

  const totalDuration = useMemo(
    () => visible.reduce((sum, track) => sum + (Number.isFinite(track.duration) ? track.duration : 0), 0),
    [visible]
  )

  const title = variant === 'library' ? 'Bibliothèque' : 'Favoris'
  const overline = variant === 'library' ? 'Votre collection' : 'Vos coups de cœur'

  return (
    <Box sx={{ height: '100%', overflowY: 'auto', px: { xs: 2.5, md: 4 }, py: 3.25 }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 2,
          mb: 2.5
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
              <TrackRow key={track.id} track={track} index={index} queue={visibleIds} />
            ))}
          </Box>
        </Box>
      ) : (
        <EmptyList variant={variant} hasQuery={Boolean(normalizedQuery)} t={t} />
      )}
    </Box>
  )
}
