import { Box, ButtonBase, IconButton, Slider, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded'
import PauseRoundedIcon from '@mui/icons-material/PauseRounded'
import SkipNextRoundedIcon from '@mui/icons-material/SkipNextRounded'
import SkipPreviousRoundedIcon from '@mui/icons-material/SkipPreviousRounded'
import ShuffleRoundedIcon from '@mui/icons-material/ShuffleRounded'
import RepeatRoundedIcon from '@mui/icons-material/RepeatRounded'
import RepeatOneRoundedIcon from '@mui/icons-material/RepeatOneRounded'
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded'
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded'
import VolumeUpRoundedIcon from '@mui/icons-material/VolumeUpRounded'
import VolumeDownRoundedIcon from '@mui/icons-material/VolumeDownRounded'
import VolumeOffRoundedIcon from '@mui/icons-material/VolumeOffRounded'
import LyricsRoundedIcon from '@mui/icons-material/LyricsRounded'
import { CoverArt } from './CoverArt'
import { SeekSlider } from './SeekSlider'
import { usePlayer } from '../state/PlayerContext'
import { formatTime } from '../lib/format'
import { getTonal, type TonalTokens } from '../theme'

const timeStyle = {
  fontSize: 11,
  fontWeight: 600,
  minWidth: 38,
  textAlign: 'center',
  fontVariantNumeric: 'tabular-nums'
} as const

interface MiniIconButtonProps {
  label: string
  onClick: () => void
  t: TonalTokens
  active?: boolean
  disabled?: boolean
  size?: number
  children: React.ReactNode
}

function MiniIconButton({ label, onClick, t, active = false, disabled = false, size = 36, children }: MiniIconButtonProps): React.JSX.Element {
  return (
    <Tooltip title={label}>
      <span>
        <IconButton
          aria-label={label}
          aria-pressed={active}
          onClick={onClick}
          disabled={disabled}
          sx={{
            width: size,
            height: size,
            color: active ? t.primary : t.textVariant,
            '&:hover': { bgcolor: alpha(t.text, 0.08), color: active ? t.primary : t.text },
            '&.Mui-disabled': { color: alpha(t.textVariant, 0.4) }
          }}
        >
          {children}
        </IconButton>
      </span>
    </Tooltip>
  )
}

export function MiniPlayer(): React.JSX.Element {
  const {
    tracks,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    muted,
    togglePlay,
    next,
    previous,
    setVolume,
    toggleMute,
    shuffle,
    toggleShuffle,
    repeat,
    cycleRepeat,
    isFavorite,
    toggleFavorite,
    lyricsOpen,
    toggleLyrics,
    setView
  } = usePlayer()
  const theme = useTheme()
  const t = getTonal(theme)

  const favorite = currentTrack ? isFavorite(currentTrack.id) : false
  const volumeIcon =
    muted || volume === 0 ? (
      <VolumeOffRoundedIcon />
    ) : volume < 0.5 ? (
      <VolumeDownRoundedIcon />
    ) : (
      <VolumeUpRoundedIcon />
    )
  const repeatLabel =
    repeat === 'off' ? 'Répétition : désactivée' : repeat === 'all' ? 'Répétition : tout' : 'Répétition : ce morceau'

  return (
    <Box
      component="footer"
      sx={{
        mx: 2,
        mb: 1.5,
        px: 2,
        height: 86,
        flexShrink: 0,
        borderRadius: '28px',
        bgcolor: t.surface,
        border: `1px solid ${t.outline}`,
        display: 'grid',
        gridTemplateColumns: 'minmax(220px, 1fr) minmax(330px, 1.5fr) minmax(150px, 1fr)',
        alignItems: 'center',
        columnGap: 2
      }}
    >
      {/* Morceau en cours */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
        {currentTrack ? (
          <>
            <ButtonBase
              onClick={() => setView('now')}
              aria-label={`Afficher l’écran Lecture pour ${currentTrack.title}`}
              data-testid="mini-player-track"
              sx={{
                flex: 1,
                minWidth: 0,
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                textAlign: 'left',
                color: 'inherit',
                borderRadius: '16px',
                p: 0.5,
                m: -0.5,
                transition: 'background-color 120ms ease',
                '&:hover': { bgcolor: alpha(t.text, 0.06) },
                '&:hover .mini-player-track-title': {
                  textDecoration: 'underline',
                  textDecorationThickness: '1px',
                  textUnderlineOffset: '3px'
                },
                '&:focus-visible': { outline: `2px solid ${t.primary}`, outlineOffset: 2 }
              }}
            >
              <CoverArt coverFile={currentTrack.coverFile} size={52} radius={14} />
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography
                  variant="body2"
                  noWrap
                  title={currentTrack.title}
                  className="mini-player-track-title"
                  sx={{ fontWeight: 600, color: t.text, fontSize: 14 }}
                >
                  {currentTrack.title}
                </Typography>
                <Typography
                  variant="caption"
                  noWrap
                  title={currentTrack.artist}
                  sx={{ display: 'block', color: t.textVariant }}
                >
                  {currentTrack.artist}
                </Typography>
              </Box>
            </ButtonBase>
            <MiniIconButton
              label={favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              onClick={() => toggleFavorite(currentTrack.id)}
              active={favorite}
              t={t}
            >
              {favorite ? <FavoriteRoundedIcon fontSize="small" /> : <FavoriteBorderRoundedIcon fontSize="small" />}
            </MiniIconButton>
            <MiniIconButton
              label={lyricsOpen ? 'Masquer les paroles' : 'Afficher les paroles'}
              onClick={toggleLyrics}
              active={lyricsOpen}
              t={t}
            >
              <LyricsRoundedIcon fontSize="small" />
            </MiniIconButton>
          </>
        ) : (
          <>
            <CoverArt coverFile={null} size={52} radius={14} iconSize={24} />
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="body2" noWrap sx={{ fontWeight: 600, color: t.text, fontSize: 14 }}>
                Aucune lecture
              </Typography>
              <Typography variant="caption" noWrap sx={{ display: 'block', color: t.textVariant }}>
                Choisissez un morceau dans la bibliothèque
              </Typography>
            </Box>
          </>
        )}
      </Box>

      {/* Contrôles de lecture */}
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.25, minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <MiniIconButton label={shuffle ? 'Aléatoire : activé' : 'Aléatoire : désactivé'} onClick={toggleShuffle} active={shuffle} t={t} size={32}>
            <ShuffleRoundedIcon sx={{ fontSize: 18 }} />
          </MiniIconButton>
          <MiniIconButton label="Morceau précédent" onClick={previous} disabled={!currentTrack} t={t}>
            <SkipPreviousRoundedIcon sx={{ fontSize: 26 }} />
          </MiniIconButton>
          <Tooltip title={isPlaying ? 'Pause' : 'Lecture'}>
            <span>
              <IconButton
                aria-label={isPlaying ? 'Pause' : 'Lecture'}
                onClick={togglePlay}
                disabled={!currentTrack && tracks.length === 0}
                sx={{
                  width: 54,
                  height: 40,
                  bgcolor: t.primary,
                  color: t.onPrimary,
                  '&:hover': { bgcolor: t.primary, filter: 'brightness(1.06)' },
                  '&.Mui-disabled': { bgcolor: alpha(t.primary, 0.35), color: alpha(t.onPrimary, 0.6) }
                }}
              >
                {isPlaying ? <PauseRoundedIcon sx={{ fontSize: 26 }} /> : <PlayArrowRoundedIcon sx={{ fontSize: 28 }} />}
              </IconButton>
            </span>
          </Tooltip>
          <MiniIconButton label="Morceau suivant" onClick={next} disabled={!currentTrack} t={t}>
            <SkipNextRoundedIcon sx={{ fontSize: 26 }} />
          </MiniIconButton>
          <MiniIconButton label={repeatLabel} onClick={cycleRepeat} active={repeat !== 'off'} t={t} size={32}>
            {repeat === 'one' ? <RepeatOneRoundedIcon sx={{ fontSize: 18 }} /> : <RepeatRoundedIcon sx={{ fontSize: 18 }} />}
          </MiniIconButton>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%' }}>
          <Typography variant="caption" sx={{ ...timeStyle, color: t.textVariant }}>
            {formatTime(currentTime)}
          </Typography>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <SeekSlider showTimes={false} dense />
          </Box>
          <Typography variant="caption" sx={{ ...timeStyle, color: t.textVariant }}>
            {formatTime(duration)}
          </Typography>
        </Box>
      </Box>

      {/* Volume */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, justifyContent: 'flex-end', minWidth: 0 }}>
        <MiniIconButton
          label={muted || volume === 0 ? 'Activer le son' : 'Couper le son'}
          onClick={toggleMute}
          t={t}
        >
          {volumeIcon}
        </MiniIconButton>
        <Box sx={{ width: 104, mr: 0.5 }}>
          <Slider
            value={muted ? 0 : volume}
            min={0}
            max={1}
            step={0.01}
            size="small"
            aria-label="Volume"
            onChange={(_, value) => setVolume(typeof value === 'number' ? value : value[0])}
          />
        </Box>
      </Box>
    </Box>
  )
}
