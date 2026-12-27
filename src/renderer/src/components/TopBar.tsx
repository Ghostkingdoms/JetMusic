import { Box, Button, CircularProgress, IconButton, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import FolderOpenRoundedIcon from '@mui/icons-material/FolderOpenRounded'
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded'
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded'
import PushPinRoundedIcon from '@mui/icons-material/PushPinRounded'
import { JetLogo } from './JetLogo'
import { usePlayer } from '../state/PlayerContext'
import { getTonal } from '../theme'

export function TopBar(): React.JSX.Element {
  const { themeMode, toggleTheme, addFolder, adding } = usePlayer()
  const theme = useTheme()
  const t = getTonal(theme)

  return (
    <Box
      component="header"
      className="app-drag"
      sx={{
        height: 56,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        pl: 2.5,
        // Laisse la place aux boutons natifs de la fenêtre (titleBarOverlay).
        pr: '150px'
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
        <Box sx={{ display: 'flex', filter: themeMode === 'dark' ? 'drop-shadow(0 8px 14px rgba(0,0,0,0.38))' : 'drop-shadow(0 8px 14px rgba(32,74,24,0.2))' }}>
          <JetLogo size={36} />
        </Box>
        <Typography
          component="span"
          sx={{ fontSize: 19, fontWeight: 800, letterSpacing: '-0.02em', color: t.text }}
        >
          JetMusic
        </Typography>
        <Box
          component="span"
          sx={{
            ml: 0.5,
            px: 1.1,
            py: 0.3,
            borderRadius: '999px',
            bgcolor: alpha(t.primary, 0.14),
            color: t.primary,
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap'
          }}
        >
          Material You
        </Box>
      </Box>

      <Box className="app-no-drag" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Tooltip title={themeMode === 'dark' ? 'Passer en thème clair' : 'Passer en thème sombre'}>
          <IconButton
            aria-label="Changer de thème"
            onClick={toggleTheme}
            sx={{
              width: 40,
              height: 40,
              bgcolor: t.surfaceHigh,
              color: t.text,
              '&:hover': { bgcolor: t.surfaceHighest }
            }}
          >
            {themeMode === 'dark' ? (
              <LightModeRoundedIcon fontSize="small" />
            ) : (
              <DarkModeRoundedIcon fontSize="small" />
            )}
          </IconButton>
        </Tooltip>
        <Tooltip title="Réduire en épingle (mini-lecteur toujours visible)">
          <IconButton
            aria-label="Réduire en épingle"
            onClick={() => window.api.enterPin()}
            sx={{
              width: 40,
              height: 40,
              bgcolor: t.surfaceHigh,
              color: t.text,
              '&:hover': { bgcolor: t.surfaceHighest }
            }}
          >
            <PushPinRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Button
          variant="contained"
          size="small"
          disabled={adding}
          onClick={() => void addFolder()}
          startIcon={
            adding ? <CircularProgress size={16} color="inherit" /> : <FolderOpenRoundedIcon />
          }
          sx={{
            height: 40,
            px: 2,
            bgcolor: t.primary,
            color: t.onPrimary,
            '&:hover': { bgcolor: t.primary, filter: 'brightness(1.06)' },
            '&.Mui-disabled': { bgcolor: alpha(t.primary, 0.45), color: alpha(t.onPrimary, 0.7) }
          }}
        >
          {adding ? 'Analyse…' : 'Ajouter un dossier'}
        </Button>
      </Box>
    </Box>
  )
}
