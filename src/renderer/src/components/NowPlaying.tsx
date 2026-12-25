import { Box, Button, CircularProgress, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded'
import PauseRoundedIcon from '@mui/icons-material/PauseRounded'
import SkipNextRoundedIcon from '@mui/icons-material/SkipNextRounded'
import SkipPreviousRoundedIcon from '@mui/icons-material/SkipPreviousRounded'
import ShuffleRoundedIcon from '@mui/icons-material/ShuffleRounded'
import RepeatRoundedIcon from '@mui/icons-material/RepeatRounded'
import RepeatOneRoundedIcon from '@mui/icons-material/RepeatOneRounded'
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded'
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded'
import FolderOpenRoundedIcon from '@mui/icons-material/FolderOpenRounded'
import MusicNoteRoundedIcon from '@mui/icons-material/MusicNoteRounded'
import { CoverArt } from './CoverArt'
import { SeekSlider } from './SeekSlider'
import { usePlayer } from '../state/PlayerContext'
import { getTonal, type TonalTokens } from '../theme'

const COVER_SIZE = 'clamp(140px, 23vh, 250px)'

interface TransportPillProps {
  onClick: () => void
  label: string
  background: string
  color: string
  width: number
  children: React.ReactNode
}

function TransportPill({ onClick, label, background, color, width, children }: TransportPillProps): React.JSX.Element {
  return (
    <Box
      component="button"
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      sx={{
        width,
        height: 76,
        border: 'none',
        borderRadius: '999px',
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        background,
        color,
        flexShrink: 0,
        transition: 'transform 120ms ease, filter 150ms ease',
        '&:hover': { filter: 'brightness(1.05)', transform: 'translateY(-1px)' },
        '&:active': { transform: 'scale(0.96)' },
        '&:focus-visible': { outline: `2px solid ${color}`, outlineOffset: 3 }
      }}
    >
      {children}
    </Box>
  )
}

interface CapsuleButtonProps {
  active: boolean
  onClick: () => void
  label: string
  t: TonalTokens
  children: React.ReactNode
}

function CapsuleButton({ active, onClick, label, t, children }: CapsuleButtonProps): React.JSX.Element {
  return (
    <Tooltip title={label}>
      <Box
        component="button"
        type="button"
        aria-label={label}
        aria-pressed={active}
        onClick={onClick}
        sx={{
          width: 82,
          height: 44,
          border: 'none',
          borderRadius: '999px',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: active ? t.primary : 'transparent',
          color: active ? t.onPrimary : t.text,
          transition: 'background-color 150ms ease, color 150ms ease, transform 120ms ease',
          '&:hover': { bgcolor: active ? t.primary : alpha(t.text, 0.09), transform: 'scale(1.03)' },
          '&:active': { transform: 'scale(0.96)' },
          '&:focus-visible': { outline: `2px solid ${t.primary}`, outlineOffset: 2 },
          '& svg': { fontSize: 22 }
        }}
      >
        {children}
      </Box>
    </Tooltip>
  )
}

function EmptyHero(): React.JSX.Element {
  const { addFolder, adding, libraryLoaded } = usePlayer()
  const theme = useTheme()
  const t = getTonal(theme)

  if (!libraryLoaded) {
    return (
      <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress size={32} />
      </Box>
    )
  }

  return (
    <Box sx={{ height: '100%', overflowY: 'auto', display: 'flex', px: 3, py: 3 }}>
      <Box
        sx={{
          margin: 'auto',
          maxWidth: 470,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        }}
      >
        <Box
          sx={{
            width: 210,
            height: 210,
            borderRadius: '38px',
            border: `2px dashed ${alpha(t.text, 0.22)}`,
            bgcolor: alpha(t.surfaceHigh, 0.55),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: t.textVariant,
            mb: 3.5
          }}
        >
          <MusicNoteRoundedIcon sx={{ fontSize: 92, opacity: 0.55 }} />
        </Box>
        <Typography variant="h4" sx={{ fontSize: 30 }}>
          Aucune musique en lecture
        </Typography>
        <Typography variant="body1" sx={{ color: t.textVariant, mt: 1.5, lineHeight: 1.6 }}>
          Ajoutez un dossier de musique ou glissez-déposez vos fichiers MP3, M4A ou AAC pour
          commencer.
        </Typography>
        <Button
          variant="contained"
          size="large"
          disabled={adding}
          onClick={() => void addFolder()}
          startIcon={adding ? <CircularProgress size={18} color="inherit" /> : <FolderOpenRoundedIcon />}
          sx={{ mt: 3.5 }}
        >
          {adding ? 'Analyse en cours…' : 'Ajouter un dossier'}
        </Button>
      </Box>
    </Box>
  )
}

export function NowPlaying(): React.JSX.Element {
  const {
    currentTrack,
    isPlaying,
    togglePlay,
    next,
    previous,
    shuffle,
    toggleShuffle,
    repeat,
    cycleRepeat,
    isFavorite,
    toggleFavorite
  } = usePlayer()
  const theme = useTheme()
  const t = getTonal(theme)

  if (!currentTrack) return <EmptyHero />

  const favorite = isFavorite(currentTrack.id)
  const repeatLabel =
    repeat === 'off' ? 'Répétition désactivée' : repeat === 'all' ? 'Répéter : toute la bibliothèque' : 'Répéter : ce morceau'

  return (
    <Box
      sx={{
        height: '100%',
        overflowY: 'auto',
        px: { xs: 2, md: 4 },
        py: 'clamp(12px, 2vh, 22px)',
        display: 'flex'
      }}
    >
      <Box
        sx={{
          margin: 'auto',
          width: '100%',
          maxWidth: 560,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        }}
      >
        <Typography
          variant="overline"
          sx={{ color: t.textVariant, mb: 1.25, lineHeight: 1.2, fontSize: 11.5 }}
        >
          En cours de lecture
        </Typography>

        <CoverArt coverFile={currentTrack.coverFile} size={COVER_SIZE} radius={30} shadow />

        <Box sx={{ width: '100%', mt: 'clamp(14px, 2.2vh, 28px)', minWidth: 0 }}>
          <Typography
            variant="h4"
            title={currentTrack.title}
            noWrap
            sx={{ fontSize: 'clamp(26px, 4.6vh, 38px)', fontWeight: 800, lineHeight: 1.15 }}
          >
            {currentTrack.title}
          </Typography>
          <Typography
            variant="h6"
            title={currentTrack.artist}
            noWrap
            sx={{ fontWeight: 400, color: t.textVariant, mt: 0.5, fontSize: 19 }}
          >
            {currentTrack.artist}
          </Typography>
        </Box>

        <Box sx={{ width: '100%', mt: 'clamp(8px, 1.6vh, 18px)' }}>
          <SeekSlider />
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 'clamp(12px, 2.2vh, 24px)' }}>
          <TransportPill
            onClick={previous}
            label="Morceau précédent"
            background={t.secondaryContainer}
            color={t.onSecondaryContainer}
            width={112}
          >
            <SkipPreviousRoundedIcon sx={{ fontSize: 34 }} />
          </TransportPill>
          <TransportPill
            onClick={togglePlay}
            label={isPlaying ? 'Pause' : 'Lecture'}
            background={t.primary}
            color={t.onPrimary}
            width={144}
          >
            {isPlaying ? (
              <PauseRoundedIcon sx={{ fontSize: 42 }} />
            ) : (
              <PlayArrowRoundedIcon sx={{ fontSize: 48, ml: 0.5 }} />
            )}
          </TransportPill>
          <TransportPill
            onClick={next}
            label="Morceau suivant"
            background={t.secondaryContainer}
            color={t.onSecondaryContainer}
            width={112}
          >
            <SkipNextRoundedIcon sx={{ fontSize: 34 }} />
          </TransportPill>
        </Box>

        <Box
          sx={{
            mt: 'clamp(12px, 2vh, 22px)',
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            p: 1,
            borderRadius: '999px',
            bgcolor: t.surfaceHigh,
            border: `1px solid ${t.outline}`
          }}
        >
          <CapsuleButton
            active={shuffle}
            onClick={toggleShuffle}
            label={shuffle ? 'Aléatoire : activé' : 'Aléatoire : désactivé'}
            t={t}
          >
            <ShuffleRoundedIcon />
          </CapsuleButton>
          <CapsuleButton active={repeat !== 'off'} onClick={cycleRepeat} label={repeatLabel} t={t}>
            {repeat === 'one' ? <RepeatOneRoundedIcon /> : <RepeatRoundedIcon />}
          </CapsuleButton>
          <CapsuleButton
            active={favorite}
            onClick={() => toggleFavorite(currentTrack.id)}
            label={favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            t={t}
          >
            {favorite ? <FavoriteRoundedIcon /> : <FavoriteBorderRoundedIcon />}
          </CapsuleButton>
        </Box>
      </Box>
    </Box>
  )
}
