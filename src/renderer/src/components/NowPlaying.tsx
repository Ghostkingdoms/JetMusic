import { Box, Button, CircularProgress, Typography, alpha, useTheme } from '@mui/material'
import FolderOpenRoundedIcon from '@mui/icons-material/FolderOpenRounded'
import { CoverArt } from './CoverArt'
import { JetLogo } from './JetLogo'
import { SeekSlider } from './SeekSlider'
import { LyricsPanel } from './LyricsPanel'
import { usePlayer } from '../state/PlayerContext'
import { getTonal } from '../theme'
import { HERO_TITLE_FONT_SIZE } from '../lib/typography'
import { mixRgb, rgba, useCoverPalette, type CoverPalette, type RGB } from '../lib/coverPalette'

/** Pochette agrandie : environ 38 % de la hauteur de fenêtre, bornée pour les petits écrans. */
const COVER_SIZE = 'clamp(200px, 38vh, 340px)'

const DARK_BASE: RGB = [11, 17, 12]
const LIGHT_BASE: RGB = [247, 251, 242]
const WHITE: RGB = [255, 255, 255]

/**
 * Construit le dégradé de fond de la vue Lecture à partir des couleurs
 * dominantes de la pochette. En thème sombre on travaille des teintes
 * profondes pour garder un texte clair lisible ; en thème clair on dilue
 * les couleurs dans le vert brume de l'application.
 */
function heroBackground(palette: CoverPalette, mode: 'light' | 'dark'): string {
  const { primary, secondary, accent } = palette

  if (mode === 'dark') {
    const baseTop = mixRgb(primary, DARK_BASE, 0.74)
    const baseMid = mixRgb(secondary, DARK_BASE, 0.82)
    const baseBottom = mixRgb(accent, DARK_BASE, 0.9)
    const hi0 = mixRgb(primary, DARK_BASE, 0.46)
    const hi1 = mixRgb(secondary, DARK_BASE, 0.52)
    const hi2 = mixRgb(accent, DARK_BASE, 0.56)
    return [
      'linear-gradient(180deg, rgba(5, 10, 6, 0.24) 0%, rgba(5, 10, 6, 0.04) 42%, rgba(5, 10, 6, 0.28) 100%)',
      `radial-gradient(78% 66% at 22% 8%, ${rgba(hi0, 0.75)} 0%, ${rgba(hi0, 0)} 68%)`,
      `radial-gradient(66% 62% at 86% 28%, ${rgba(hi1, 0.6)} 0%, ${rgba(hi1, 0)} 70%)`,
      `radial-gradient(72% 60% at 46% 108%, ${rgba(hi2, 0.5)} 0%, ${rgba(hi2, 0)} 70%)`,
      `linear-gradient(168deg, ${rgbOf(baseTop)} 0%, ${rgbOf(baseMid)} 52%, ${rgbOf(baseBottom)} 100%)`
    ].join(', ')
  }

  const baseTop = mixRgb(primary, LIGHT_BASE, 0.78)
  const baseMid = mixRgb(secondary, LIGHT_BASE, 0.86)
  const baseBottom = mixRgb(accent, LIGHT_BASE, 0.92)
  const hi0 = mixRgb(primary, WHITE, 0.24)
  const hi1 = mixRgb(secondary, WHITE, 0.3)
  const hi2 = mixRgb(accent, WHITE, 0.3)
  return [
    'linear-gradient(180deg, rgba(255, 255, 255, 0.3) 0%, rgba(255, 255, 255, 0.08) 44%, rgba(255, 255, 255, 0.36) 100%)',
    `radial-gradient(78% 66% at 22% 8%, ${rgba(hi0, 0.52)} 0%, ${rgba(hi0, 0)} 68%)`,
    `radial-gradient(66% 62% at 86% 28%, ${rgba(hi1, 0.44)} 0%, ${rgba(hi1, 0)} 70%)`,
    `radial-gradient(72% 60% at 46% 108%, ${rgba(hi2, 0.38)} 0%, ${rgba(hi2, 0)} 70%)`,
    `linear-gradient(168deg, ${rgbOf(baseTop)} 0%, ${rgbOf(baseMid)} 52%, ${rgbOf(baseBottom)} 100%)`
  ].join(', ')
}

/** Petit helper local pour éviter d'importer `rgb` sous un nom qui masque une variable. */
function rgbOf(color: RGB): string {
  return `rgb(${color[0]}, ${color[1]}, ${color[2]})`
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
    <Box
      sx={{
        height: '100%',
        overflowY: 'auto',
        display: 'flex',
        px: 3,
        py: 3,
        background: t.heroGradient
      }}
    >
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
            mb: 3.5,
            display: 'flex',
            filter:
              theme.palette.mode === 'dark'
                ? 'drop-shadow(0 26px 38px rgba(0, 0, 0, 0.5))'
                : 'drop-shadow(0 24px 34px rgba(32, 74, 24, 0.24))'
          }}
        >
          <JetLogo size={140} />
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
  const { currentTrack, lyricsOpen } = usePlayer()
  const theme = useTheme()
  const t = getTonal(theme)
  const palette = useCoverPalette(currentTrack?.coverFile ?? null)

  if (!currentTrack) return <EmptyHero />

  const mode = theme.palette.mode === 'light' ? 'light' : 'dark'
  const isDark = mode === 'dark'
  const background = palette ? heroBackground(palette, mode) : t.heroGradient
  const coverGlow = palette
    ? `0 36px 90px -30px ${rgba(isDark ? mixRgb(palette.primary, DARK_BASE, 0.2) : palette.primary, isDark ? 0.8 : 0.5)}`
    : '0 28px 56px -26px rgba(0, 0, 0, 0.55)'

  return (
    <Box
      sx={{
        height: '100%',
        overflowY: lyricsOpen ? 'hidden' : 'auto',
        display: 'flex',
        px: { xs: 2, md: 4 },
        py: lyricsOpen ? 'clamp(12px, 2.4vh, 24px)' : 'clamp(14px, 2.6vh, 28px)',
        background,
        transition: 'background 500ms ease'
      }}
    >
      {lyricsOpen ? (
        <LyricsPanel key={currentTrack.id} track={currentTrack} isDark={isDark} />
      ) : (
      <Box
        sx={{
          margin: 'auto',
          width: '100%',
          maxWidth: 680,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center'
        }}
      >
        <Typography
          variant="overline"
          sx={{
            mb: 'clamp(10px, 1.8vh, 18px)',
            lineHeight: 1.2,
            fontSize: 11.5,
            letterSpacing: '0.18em',
            color: isDark ? 'rgba(242, 249, 236, 0.84)' : alpha(t.text, 0.76),
            textShadow: isDark ? '0 2px 14px rgba(0, 0, 0, 0.5)' : 'none'
          }}
        >
          En cours de lecture
        </Typography>

        <Box
          sx={{
            borderRadius: '36px',
            boxShadow: coverGlow,
            transition: 'box-shadow 500ms ease'
          }}
        >
          <CoverArt coverFile={currentTrack.coverFile} size={COVER_SIZE} radius={34} />
        </Box>

        <Box sx={{ width: '100%', mt: 'clamp(16px, 2.8vh, 28px)', minWidth: 0 }}>
          <Typography
            variant="h4"
            title={currentTrack.title}
            noWrap
            sx={{
              fontSize: HERO_TITLE_FONT_SIZE,
              fontWeight: 800,
              letterSpacing: '-0.03em',
              lineHeight: 1.12,
              color: isDark ? '#F5FAF0' : '#10200E',
              textShadow: isDark ? '0 3px 24px rgba(0, 0, 0, 0.45)' : 'none'
            }}
          >
            {currentTrack.title}
          </Typography>
          <Typography
            variant="h6"
            title={currentTrack.artist}
            noWrap
            sx={{
              mt: 0.75,
              fontSize: 'clamp(17px, 2.3vh, 21px)',
              fontWeight: 500,
              color: isDark ? 'rgba(235, 244, 228, 0.84)' : alpha(t.text, 0.76),
              textShadow: isDark ? '0 2px 16px rgba(0, 0, 0, 0.35)' : 'none'
            }}
          >
            {currentTrack.artist}
          </Typography>
          {currentTrack.album && (
            <Typography
              variant="body2"
              title={currentTrack.album}
              noWrap
              sx={{
                mt: 0.75,
                fontSize: 13.5,
                fontWeight: 600,
                letterSpacing: '0.015em',
                color: isDark ? 'rgba(235, 244, 228, 0.62)' : alpha(t.text, 0.6),
                textShadow: isDark ? '0 2px 12px rgba(0, 0, 0, 0.3)' : 'none'
              }}
            >
              {currentTrack.album}
            </Typography>
          )}
        </Box>

        <Box sx={{ width: '100%', maxWidth: 520, mt: 'clamp(12px, 2.4vh, 24px)', px: 1 }}>
          <SeekSlider />
        </Box>
      </Box>
      )}
    </Box>
  )
}
