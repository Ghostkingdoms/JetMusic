import { Box, ButtonBase, Typography, alpha, useTheme } from '@mui/material'
import GraphicEqRoundedIcon from '@mui/icons-material/GraphicEqRounded'
import LibraryMusicRoundedIcon from '@mui/icons-material/LibraryMusicRounded'
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded'
import FolderOpenRoundedIcon from '@mui/icons-material/FolderOpenRounded'
import FolderRoundedIcon from '@mui/icons-material/FolderRounded'
import QueueMusicRoundedIcon from '@mui/icons-material/QueueMusicRounded'
import FormatListBulletedRoundedIcon from '@mui/icons-material/FormatListBulletedRounded'
import { usePlayer, type View } from '../state/PlayerContext'
import { getTonal } from '../theme'

const NAV_ITEMS: { view: View; label: string; icon: React.JSX.Element }[] = [
  { view: 'now', label: 'Lecture', icon: <GraphicEqRoundedIcon /> },
  { view: 'library', label: 'Bibliothèque', icon: <LibraryMusicRoundedIcon /> },
  { view: 'favorites', label: 'Favoris', icon: <FavoriteBorderRoundedIcon /> },
  { view: 'queue', label: 'File d’attente', icon: <FormatListBulletedRoundedIcon /> },
  { view: 'playlists', label: 'Playlists', icon: <QueueMusicRoundedIcon /> },
  { view: 'folders', label: 'Dossiers', icon: <FolderRoundedIcon /> }
]

export function Sidebar(): React.JSX.Element {
  const { view, setView, tracks, folders, favorites, playlists, queue } = usePlayer()
  const theme = useTheme()
  const t = getTonal(theme)

  const counts: Record<View, number | null> = {
    now: null,
    library: tracks.length,
    favorites: favorites.length,
    queue: queue.length,
    playlists: playlists.length,
    folders: folders.length
  }

  return (
    <Box
      component="nav"
      aria-label="Navigation principale"
      sx={{
        width: 228,
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        pt: 1,
        pb: 1,
        px: 2,
        gap: 0.75
      }}
    >
      <Typography
        variant="overline"
        sx={{ color: t.textVariant, px: 2, mb: 0.5, fontSize: 11, lineHeight: 1.6 }}
      >
        Navigation
      </Typography>

      {NAV_ITEMS.map((item) => {
        const active = view === item.view
        return (
          <ButtonBase
            key={item.view}
            onClick={() => setView(item.view)}
            aria-current={active ? 'page' : undefined}
            sx={{
              height: 48,
              px: 2,
              borderRadius: '999px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-start',
              gap: 1.5,
              color: active ? t.onSecondaryContainer : t.text,
              bgcolor: active ? t.secondaryContainer : 'transparent',
              transition: 'background-color 150ms ease, color 150ms ease',
              '&:hover': { bgcolor: active ? t.secondaryContainer : alpha(t.text, 0.07) },
              '&:focus-visible': { outline: `2px solid ${t.primary}`, outlineOffset: 2 }
            }}
          >
            <Box
              component="span"
              sx={{
                display: 'flex',
                color: active ? t.onSecondaryContainer : t.textVariant,
                '& svg': { fontSize: 22 }
              }}
            >
              {item.icon}
            </Box>
            <Box
              component="span"
              sx={{ flex: 1, textAlign: 'left', fontSize: 15, fontWeight: active ? 700 : 500 }}
            >
              {item.label}
            </Box>
            {counts[item.view] !== null && (
              <Box
                component="span"
                sx={{
                  fontSize: 12,
                  fontWeight: 600,
                  fontVariantNumeric: 'tabular-nums',
                  color: active ? alpha(t.onSecondaryContainer, 0.8) : t.textVariant
                }}
              >
                {counts[item.view]}
              </Box>
            )}
          </ButtonBase>
        )
      })}

      {folders.length === 0 && tracks.length === 0 && (
        <Box
          data-testid="add-music-guide"
          sx={{
            mt: 'auto',
            p: 2,
            borderRadius: '24px',
            bgcolor: t.surface,
            border: `1px solid ${t.outline}`
          }}
        >
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: '12px',
              bgcolor: t.primaryContainer,
              color: t.onPrimaryContainer,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mb: 1.25
            }}
          >
            <FolderOpenRoundedIcon sx={{ fontSize: 20 }} />
          </Box>
          <Typography variant="body2" sx={{ fontWeight: 600, color: t.text, mb: 0.5 }}>
            Ajoutez votre musique
          </Typography>
          <Typography variant="caption" sx={{ color: t.textVariant, lineHeight: 1.55, display: 'block' }}>
            Glissez-déposez des dossiers ou des fichiers MP3, M4A et AAC dans la fenêtre.
          </Typography>
        </Box>
      )}
    </Box>
  )
}
