import { Box, IconButton, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import GraphicEqRoundedIcon from '@mui/icons-material/GraphicEqRounded'
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded'
import PauseRoundedIcon from '@mui/icons-material/PauseRounded'
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded'
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import type { Track } from '../../../shared/types'
import { CoverArt } from './CoverArt'
import { TrackActionsMenu } from './TrackActionsMenu'
import { usePlayer } from '../state/PlayerContext'
import { formatTime } from '../lib/format'
import { getTonal } from '../theme'

interface TrackRowProps {
  track: Track
  index: number
  /** File de lecture à utiliser au clic (sinon toute la bibliothèque). */
  queue?: string[]
  /** Affiche une action « Retirer de la playlist » à la place du cœur. */
  onRemove?: () => void
  /** Met brièvement le morceau en évidence (cible du bouton « Aller au morceau en cours »). */
  highlighted?: boolean
}

export function TrackRow({ track, index, queue, onRemove, highlighted = false }: TrackRowProps): React.JSX.Element {
  const { currentTrack, isPlaying, playTrack, isFavorite, toggleFavorite } = usePlayer()
  const theme = useTheme()
  const t = getTonal(theme)

  const isCurrent = currentTrack?.id === track.id
  const favorite = isFavorite(track.id)

  const activate = (): void => {
    playTrack(track.id, queue)
  }

  return (
    <Box
      component="li"
      className="track-row"
      data-track-id={track.id}
      data-highlighted={highlighted ? 'true' : undefined}
      sx={{
        display: 'flex',
        alignItems: 'center',
        pr: 1.5,
        transition: 'background-color 500ms ease, box-shadow 500ms ease',
        bgcolor: isCurrent
          ? alpha(t.primary, theme.palette.mode === 'dark' ? 0.1 : 0.12)
          : highlighted
            ? alpha(t.primary, theme.palette.mode === 'dark' ? 0.16 : 0.18)
            : 'transparent',
        boxShadow: highlighted ? `inset 3px 0 0 ${t.primary}` : 'none',
        '& + &': { borderTop: `1px solid ${alpha(t.text, 0.06)}` },
        '&:hover': {
          bgcolor: isCurrent ? alpha(t.primary, 0.16) : alpha(t.text, 0.05),
          '.track-cover-overlay': { opacity: 1 }
        }
      }}
    >
      <Box
        role="button"
        tabIndex={0}
        aria-label={`${isCurrent && isPlaying ? 'Mettre en pause' : 'Lire'} ${track.title} — ${track.artist}`}
        onClick={activate}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            activate()
          }
        }}
        sx={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          alignItems: 'center',
          gap: 1.75,
          py: 1.25,
          pl: 2.25,
          pr: 1,
          cursor: 'pointer',
          '&:focus-visible': {
            outline: `2px solid ${t.primary}`,
            outlineOffset: -2,
            borderRadius: '14px'
          }
        }}
      >
        <Box
          sx={{
            width: 26,
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: isCurrent ? t.primary : t.textVariant,
            fontSize: 13,
            fontWeight: 500,
            fontVariantNumeric: 'tabular-nums'
          }}
        >
          {isCurrent ? <GraphicEqRoundedIcon sx={{ fontSize: 20 }} /> : index + 1}
        </Box>

        <Box sx={{ position: 'relative', flexShrink: 0 }}>
          <CoverArt coverFile={track.coverFile} size={46} radius={12} iconSize={22} />
          <Box
            className="track-cover-overlay"
            sx={{
              position: 'absolute',
              inset: 0,
              borderRadius: '12px',
              bgcolor: 'rgba(0, 0, 0, 0.42)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: 0,
              transition: 'opacity 120ms ease'
            }}
          >
            {isCurrent && isPlaying ? (
              <PauseRoundedIcon sx={{ fontSize: 24 }} />
            ) : (
              <PlayArrowRoundedIcon sx={{ fontSize: 26 }} />
            )}
          </Box>
        </Box>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            variant="body2"
            noWrap
            title={track.title}
            sx={{ fontWeight: 600, fontSize: 14.5, color: isCurrent ? t.primary : t.text }}
          >
            {track.title}
          </Typography>
          <Typography variant="caption" noWrap title={track.artist} sx={{ display: 'block', color: t.textVariant }}>
            {track.artist}
          </Typography>
        </Box>

        <Box sx={{ display: { xs: 'none', lg: 'block' }, width: 170, flexShrink: 0, pr: 1 }}>
          <Typography
            variant="caption"
            noWrap
            title={track.album || undefined}
            sx={{ display: 'block', color: t.textVariant }}
          >
            {track.album || '—'}
          </Typography>
        </Box>

        <Box
          component="span"
          sx={{
            width: 48,
            flexShrink: 0,
            textAlign: 'right',
            fontSize: 13,
            color: t.textVariant,
            fontVariantNumeric: 'tabular-nums'
          }}
        >
          {formatTime(track.duration)}
        </Box>
      </Box>

      {onRemove ? (
        <Tooltip title="Retirer de la playlist">
          <IconButton
            size="small"
            aria-label={`Retirer ${track.title} de la playlist`}
            onClick={onRemove}
            sx={{
              color: t.textVariant,
              '&:hover': { bgcolor: alpha(t.text, 0.08), color: t.text }
            }}
          >
            <DeleteOutlineRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      ) : (
        <Tooltip title={favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}>
          <IconButton
            size="small"
            aria-label={favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            aria-pressed={favorite}
            onClick={() => toggleFavorite(track.id)}
            sx={{
              color: favorite ? t.primary : t.textVariant,
              '&:hover': { bgcolor: alpha(t.text, 0.08), color: favorite ? t.primary : t.text }
            }}
          >
            {favorite ? <FavoriteRoundedIcon fontSize="small" /> : <FavoriteBorderRoundedIcon fontSize="small" />}
          </IconButton>
        </Tooltip>
      )}

      <TrackActionsMenu track={track} queue={queue} />
    </Box>
  )
}
