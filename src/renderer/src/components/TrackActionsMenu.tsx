import { useState } from 'react'
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Tooltip,
  Typography,
  alpha,
  useTheme
} from '@mui/material'
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded'
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded'
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded'
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded'
import PlaylistAddRoundedIcon from '@mui/icons-material/PlaylistAddRounded'
import SkipNextRoundedIcon from '@mui/icons-material/SkipNextRounded'
import InfoRoundedIcon from '@mui/icons-material/InfoRounded'
import DeleteForeverRoundedIcon from '@mui/icons-material/DeleteForeverRounded'
import type { Track } from '../../../shared/types'
import { usePlayer } from '../state/PlayerContext'
import { formatTime } from '../lib/format'
import { getTonal } from '../theme'

interface TrackActionsMenuProps {
  track: Track
  /** File à utiliser pour l'action « Lire » (sinon la file d'attente en cours est conservée). */
  queue?: string[]
}

interface InfoRowProps {
  label: string
  value: string
  selectable?: boolean
}

function InfoRow({ label, value, selectable = false }: InfoRowProps): React.JSX.Element {
  const theme = useTheme()
  const t = getTonal(theme)
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: '104px minmax(0, 1fr)',
        columnGap: 1.5,
        rowGap: 0.25,
        py: 1.1,
        '& + &': { borderTop: `1px solid ${alpha(t.text, 0.07)}` }
      }}
    >
      <Typography variant="caption" sx={{ color: t.textVariant, fontWeight: 600, pt: '2px' }}>
        {label}
      </Typography>
      <Typography
        variant="body2"
        sx={{
          color: t.text,
          fontWeight: 500,
          overflowWrap: 'anywhere',
          lineHeight: 1.5,
          ...(selectable ? { userSelect: 'text', cursor: 'text' } : {})
        }}
      >
        {value}
      </Typography>
    </Box>
  )
}

const DANGER = '#D93025'

export function TrackActionsMenu({ track, queue }: TrackActionsMenuProps): React.JSX.Element {
  const {
    playFromStart,
    isFavorite,
    toggleFavorite,
    addToQueue,
    playNext,
    deleteTrack
  } = usePlayer()
  const theme = useTheme()
  const t = getTonal(theme)
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)
  const [infoOpen, setInfoOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const open = Boolean(anchorEl)
  const favorite = isFavorite(track.id)
  const closeMenu = (): void => setAnchorEl(null)

  const confirmDelete = async (): Promise<void> => {
    setDeleting(true)
    const ok = await deleteTrack(track.id)
    if (ok) setDeleteOpen(false)
    else setDeleting(false)
  }

  return (
    <>
      <Tooltip title="Plus d’options">
        <IconButton
          size="small"
          aria-label={`Plus d’options pour ${track.title}`}
          aria-haspopup="menu"
          aria-expanded={open ? 'true' : undefined}
          onClick={(event) => setAnchorEl(event.currentTarget)}
          sx={{
            color: t.textVariant,
            '&:hover': { bgcolor: alpha(t.text, 0.08), color: t.text }
          }}
        >
          <MoreVertRoundedIcon fontSize="small" />
        </IconButton>
      </Tooltip>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={closeMenu}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: {
              minWidth: 252,
              mt: 0.5,
              borderRadius: '18px',
              bgcolor: t.surfaceHigh,
              color: t.text,
              border: `1px solid ${t.outline}`,
              boxShadow: '0 22px 54px -18px rgba(0, 0, 0, 0.55)',
              '& .MuiList-root': { py: 1, px: 0.75 }
            }
          },
          list: { 'aria-label': `Actions pour ${track.title}` }
        }}
      >
        <MenuItem
          onClick={() => {
            closeMenu()
            playFromStart(track, queue)
          }}
          sx={{ borderRadius: '12px', py: 1 }}
        >
          <ListItemIcon sx={{ minWidth: 32, color: t.primary }}>
            <PlayArrowRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Lire" slotProps={{ primary: { sx: { fontSize: 14, fontWeight: 600 } } }} />
        </MenuItem>

        <MenuItem
          onClick={() => {
            closeMenu()
            toggleFavorite(track.id)
          }}
          sx={{ borderRadius: '12px', py: 1 }}
        >
          <ListItemIcon sx={{ minWidth: 32, color: favorite ? t.primary : t.textVariant }}>
            {favorite ? <FavoriteRoundedIcon fontSize="small" /> : <FavoriteBorderRoundedIcon fontSize="small" />}
          </ListItemIcon>
          <ListItemText
            primary={favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            slotProps={{ primary: { sx: { fontSize: 14 } } }}
          />
        </MenuItem>

        <MenuItem
          onClick={() => {
            closeMenu()
            addToQueue(track.id)
          }}
          sx={{ borderRadius: '12px', py: 1 }}
        >
          <ListItemIcon sx={{ minWidth: 32, color: t.textVariant }}>
            <PlaylistAddRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary="Ajouter à la file d’attente"
            slotProps={{ primary: { sx: { fontSize: 14 } } }}
          />
        </MenuItem>

        <MenuItem
          onClick={() => {
            closeMenu()
            playNext(track.id)
          }}
          sx={{ borderRadius: '12px', py: 0.75 }}
        >
          <ListItemIcon sx={{ minWidth: 32, color: t.textVariant }}>
            <SkipNextRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary="Suivant"
            secondary="Lire juste après le morceau en cours"
            slotProps={{
              primary: { sx: { fontSize: 14 } },
              secondary: { sx: { fontSize: 11.5, color: t.textVariant, mt: 0.15 } }
            }}
          />
        </MenuItem>

        <Divider sx={{ my: 0.75, borderColor: t.outline }} />

        <MenuItem
          onClick={() => {
            closeMenu()
            setInfoOpen(true)
          }}
          sx={{ borderRadius: '12px', py: 1 }}
        >
          <ListItemIcon sx={{ minWidth: 32, color: t.textVariant }}>
            <InfoRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Infos" slotProps={{ primary: { sx: { fontSize: 14 } } }} />
        </MenuItem>

        <Divider sx={{ my: 0.75, borderColor: t.outline }} />

        <MenuItem
          onClick={() => {
            closeMenu()
            setDeleteOpen(true)
          }}
          sx={{
            borderRadius: '12px',
            py: 1,
            color: DANGER,
            '&:hover': { bgcolor: alpha(DANGER, 0.1) }
          }}
        >
          <ListItemIcon sx={{ minWidth: 32, color: DANGER }}>
            <DeleteForeverRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary="Supprimer définitivement"
            slotProps={{ primary: { sx: { fontSize: 14, fontWeight: 600 } } }}
          />
        </MenuItem>
      </Menu>

      <Dialog
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        maxWidth="xs"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              borderRadius: '28px',
              bgcolor: t.surface,
              color: t.text,
              border: `1px solid ${t.outline}`,
              backgroundImage: 'none'
            }
          }
        }}
      >
        <DialogTitle sx={{ pt: 3, pb: 1, px: 3 }}>
          <Typography variant="overline" sx={{ color: t.primary, fontSize: 10.5 }}>
            Morceau
          </Typography>
          <Typography variant="h6" sx={{ fontWeight: 800, fontSize: 22, lineHeight: 1.25 }}>
            Informations
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ px: 3, pb: 1 }}>
          <Box sx={{ mt: 0.5 }}>
            <InfoRow label="Titre" value={track.title} />
            <InfoRow label="Artiste" value={track.artist} />
            <InfoRow label="Album" value={track.album || '—'} />
            <InfoRow label="Durée" value={formatTime(track.duration)} />
            <InfoRow label="Fichier" value={track.fileName} />
            <InfoRow label="Chemin" value={track.path} selectable />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, pt: 1.5 }}>
          <Button variant="contained" onClick={() => setInfoOpen(false)}>
            Fermer
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={deleteOpen}
        onClose={() => {
          if (!deleting) setDeleteOpen(false)
        }}
        maxWidth="xs"
        fullWidth
        slotProps={{
          paper: {
            sx: {
              borderRadius: '28px',
              bgcolor: t.surface,
              color: t.text,
              border: `1px solid ${t.outline}`,
              backgroundImage: 'none'
            }
          }
        }}
      >
        <Box data-testid="delete-track-dialog">
          <DialogTitle sx={{ pt: 3, pb: 1, px: 3 }}>
            <Typography variant="overline" sx={{ color: DANGER, fontSize: 10.5 }}>
              Suppression définitive
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 800, fontSize: 22, lineHeight: 1.25 }}>
              Supprimer ce morceau ?
            </Typography>
          </DialogTitle>
          <DialogContent sx={{ px: 3, pb: 1 }}>
            <Typography variant="body2" sx={{ fontWeight: 700, fontSize: 15 }}>
              {track.title}
            </Typography>
            <Typography variant="caption" sx={{ display: 'block', color: t.textVariant, mt: 0.25 }}>
              {track.artist}
            </Typography>
            <Box
              sx={{
                mt: 1.5,
                p: 1.5,
                borderRadius: '16px',
                bgcolor: alpha(DANGER, 0.09),
                border: `1px solid ${alpha(DANGER, 0.28)}`
              }}
            >
              <Typography variant="body2" sx={{ color: DANGER, fontWeight: 600, lineHeight: 1.6 }}>
                Le fichier audio sera supprimé définitivement de votre disque, ainsi que le morceau de
                la bibliothèque, des favoris, des playlists et de la file d’attente. Cette action est
                irréversible.
              </Typography>
              <Typography
                variant="caption"
                sx={{ display: 'block', mt: 1, color: t.textVariant, overflowWrap: 'anywhere', userSelect: 'text' }}
              >
                {track.path}
              </Typography>
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, pt: 1.5, gap: 0.5 }}>
            <Button disabled={deleting} onClick={() => setDeleteOpen(false)}>
              Annuler
            </Button>
            <Button
              variant="contained"
              disabled={deleting}
              onClick={() => void confirmDelete()}
              startIcon={
                deleting ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <DeleteForeverRoundedIcon />
                )
              }
              sx={{
                bgcolor: DANGER,
                color: '#FFFFFF',
                '&:hover': { bgcolor: DANGER, filter: 'brightness(1.08)' }
              }}
            >
              Supprimer définitivement
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </>
  )
}
