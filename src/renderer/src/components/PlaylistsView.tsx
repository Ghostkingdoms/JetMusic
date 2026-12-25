import { useEffect, useMemo, useState } from 'react'
import {
  Box,
  Button,
  ButtonBase,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputBase,
  TextField,
  Tooltip,
  Typography,
  alpha,
  useTheme
} from '@mui/material'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded'
import PlaylistAddRoundedIcon from '@mui/icons-material/PlaylistAddRounded'
import QueueMusicRoundedIcon from '@mui/icons-material/QueueMusicRounded'
import SearchRoundedIcon from '@mui/icons-material/SearchRounded'
import type { Playlist, Track } from '../../../shared/types'
import { CoverArt } from './CoverArt'
import { TrackRow } from './TrackRow'
import { usePlayer } from '../state/PlayerContext'
import { formatTime, formatTotalDuration, pluralize } from '../lib/format'
import { getTonal } from '../theme'

const DIALOG_PAPER_SX = {
  borderRadius: '28px',
  backgroundImage: 'none'
} as const

const DIALOG_FIELD_SX = {
  '& .MuiOutlinedInput-root': { borderRadius: '16px' }
} as const

/** Mosaïque de pochettes (1 à 4) ou visuel Material You par défaut. */
function PlaylistArtwork({ tracks }: { tracks: Track[] }): React.JSX.Element {
  const theme = useTheme()
  const t = getTonal(theme)
  const covers = tracks
    .map((track) => track.coverFile)
    .filter((file): file is string => Boolean(file))
    .slice(0, 4)

  if (covers.length === 0) {
    return (
      <Box
        sx={{
          width: '100%',
          aspectRatio: '1 / 1',
          borderRadius: '24px',
          background: `linear-gradient(145deg, ${t.primaryContainer} 0%, ${t.surfaceHigh} 100%)`,
          color: t.onPrimaryContainer,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <QueueMusicRoundedIcon sx={{ fontSize: 56, opacity: 0.85 }} />
      </Box>
    )
  }

  return (
    <Box
      sx={{
        width: '100%',
        aspectRatio: '1 / 1',
        borderRadius: '24px',
        overflow: 'hidden',
        bgcolor: t.surfaceHigh,
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gridTemplateRows: '1fr 1fr',
        gap: '2px'
      }}
    >
      {covers.map((file, index) => {
        let placement: Record<string, string> | undefined
        if (covers.length === 1) placement = { gridColumn: '1 / -1', gridRow: '1 / -1' }
        else if (covers.length === 2) placement = { gridColumn: `${index + 1}`, gridRow: '1 / -1' }
        else if (covers.length === 3 && index === 0) placement = { gridRow: '1 / -1' }
        return (
          <Box key={`${file}-${index}`} sx={{ minWidth: 0, minHeight: 0, ...placement }}>
            <CoverArt coverFile={file} size="100%" radius={0} iconSize={40} />
          </Box>
        )
      })}
    </Box>
  )
}

interface TrackPickerProps {
  tracks: Track[]
  selectedIds: Set<string>
  onToggle: (id: string) => void
  emptyMessage?: string
}

/** Liste cochable de morceaux avec recherche instantanée. */
function TrackPicker({ tracks, selectedIds, onToggle, emptyMessage }: TrackPickerProps): React.JSX.Element {
  const theme = useTheme()
  const t = getTonal(theme)
  const [query, setQuery] = useState('')

  const normalizedQuery = query.trim().toLowerCase()
  const visible = useMemo(() => {
    if (!normalizedQuery) return tracks
    return tracks.filter((track) =>
      [track.title, track.artist, track.album, track.fileName].some((value) =>
        value.toLowerCase().includes(normalizedQuery)
      )
    )
  }, [tracks, normalizedQuery])

  return (
    <Box>
      <Box sx={{ position: 'relative', mb: 1.25 }}>
        <SearchRoundedIcon
          sx={{
            position: 'absolute',
            left: 13,
            top: '50%',
            transform: 'translateY(-50%)',
            fontSize: 19,
            color: t.textVariant,
            pointerEvents: 'none'
          }}
        />
        <InputBase
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Rechercher un titre, un artiste, un album…"
          slotProps={{ input: { 'aria-label': 'Rechercher un morceau à sélectionner' } }}
          sx={{
            width: '100%',
            height: 42,
            pl: 5,
            pr: 4.5,
            borderRadius: '999px',
            bgcolor: alpha(t.text, theme.palette.mode === 'dark' ? 0.05 : 0.04),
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
            sx={{ position: 'absolute', right: 5, top: '50%', transform: 'translateY(-50%)', color: t.textVariant }}
          >
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        )}
      </Box>

      <Box
        sx={{
          border: `1px solid ${t.outline}`,
          borderRadius: '18px',
          overflow: 'hidden',
          bgcolor: alpha(t.surface, theme.palette.mode === 'dark' ? 0.55 : 0.8)
        }}
      >
        <Box sx={{ maxHeight: 264, overflowY: 'auto' }}>
          {visible.length > 0 ? (
            visible.map((track) => {
              const checked = selectedIds.has(track.id)
              return (
                <Box
                  key={track.id}
                  component="label"
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.25,
                    px: 1.5,
                    py: 0.9,
                    cursor: 'pointer',
                    bgcolor: checked ? alpha(t.primary, 0.1) : 'transparent',
                    transition: 'background-color 120ms ease',
                    '&:hover': {
                      bgcolor: checked ? alpha(t.primary, 0.15) : alpha(t.text, 0.045)
                    },
                    '& + &': { borderTop: `1px solid ${alpha(t.text, 0.06)}` }
                  }}
                >
                  <Checkbox
                    checked={checked}
                    onChange={() => onToggle(track.id)}
                    size="small"
                    sx={{ p: 0.5, flexShrink: 0 }}
                    slotProps={{ input: { 'aria-label': `Sélectionner ${track.title}` } }}
                  />
                  <Box sx={{ flexShrink: 0 }}>
                    <CoverArt coverFile={track.coverFile} size={38} radius={10} iconSize={18} />
                  </Box>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="body2" noWrap title={track.title} sx={{ fontWeight: 600, fontSize: 13.5 }}>
                      {track.title}
                    </Typography>
                    <Typography
                      variant="caption"
                      noWrap
                      title={track.artist}
                      sx={{ display: 'block', color: t.textVariant }}
                    >
                      {track.artist}
                    </Typography>
                  </Box>
                  <Typography
                    variant="caption"
                    sx={{ flexShrink: 0, color: t.textVariant, fontVariantNumeric: 'tabular-nums' }}
                  >
                    {formatTime(track.duration)}
                  </Typography>
                </Box>
              )
            })
          ) : (
            <Box sx={{ py: 4.5, px: 3, textAlign: 'center', color: t.textVariant, fontSize: 13.5, lineHeight: 1.5 }}>
              {tracks.length === 0
                ? (emptyMessage ?? 'Aucun morceau disponible.')
                : 'Aucun morceau ne correspond à cette recherche.'}
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  )
}

export function PlaylistsView(): React.JSX.Element {
  const {
    tracks,
    playlists,
    activePlaylistId,
    openPlaylist,
    createPlaylist,
    renamePlaylist,
    deletePlaylist,
    addTracksToPlaylist,
    removeTrackFromPlaylist,
    playFromStart
  } = usePlayer()
  const theme = useTheme()
  const t = getTonal(theme)

  // --- Dialogues ---
  const [createOpen, setCreateOpen] = useState(false)
  const [createName, setCreateName] = useState('')
  const [createSelected, setCreateSelected] = useState<Set<string>>(new Set())

  const [addOpen, setAddOpen] = useState(false)
  const [addSelected, setAddSelected] = useState<Set<string>>(new Set())

  const [renameOpen, setRenameOpen] = useState(false)
  const [renameValue, setRenameValue] = useState('')

  const [deleteOpen, setDeleteOpen] = useState(false)

  const trackById = useMemo(() => new Map(tracks.map((track) => [track.id, track])), [tracks])

  const playlist = useMemo<Playlist | null>(
    () => (activePlaylistId ? (playlists.find((item) => item.id === activePlaylistId) ?? null) : null),
    [activePlaylistId, playlists]
  )

  const playlistTracks = useMemo(() => {
    if (!playlist) return []
    return playlist.trackIds
      .map((id) => trackById.get(id))
      .filter((track): track is Track => Boolean(track))
  }, [playlist, trackById])

  const playlistQueue = useMemo(() => playlistTracks.map((track) => track.id), [playlistTracks])

  const availableTracks = useMemo(() => {
    if (!playlist) return []
    const existing = new Set(playlist.trackIds)
    return tracks.filter((track) => !existing.has(track.id))
  }, [playlist, tracks])

  // Ferme les dialogues de détail quand on change de playlist ou de vue.
  useEffect(() => {
    setAddOpen(false)
    setRenameOpen(false)
    setDeleteOpen(false)
  }, [activePlaylistId])

  // Filet de sécurité si la playlist active disparaît (suppression, etc.).
  useEffect(() => {
    if (activePlaylistId && !playlists.some((item) => item.id === activePlaylistId)) {
      openPlaylist(null)
    }
  }, [activePlaylistId, playlists, openPlaylist])

  // --- Actions ---
  const openCreateDialog = (): void => {
    setCreateName('')
    setCreateSelected(new Set())
    setCreateOpen(true)
  }

  const toggleSelection = (
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    id: string
  ): void => {
    setter((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleCreate = (): void => {
    const orderedIds = tracks.filter((track) => createSelected.has(track.id)).map((track) => track.id)
    const id = createPlaylist(createName, orderedIds)
    if (id) {
      setCreateOpen(false)
      openPlaylist(id)
    }
  }

  const handleAdd = (): void => {
    if (!playlist) return
    const orderedIds = availableTracks.filter((track) => addSelected.has(track.id)).map((track) => track.id)
    const added = addTracksToPlaylist(playlist.id, orderedIds)
    if (added > 0) setAddOpen(false)
  }

  const handleRename = (): void => {
    if (!playlist) return
    if (renamePlaylist(playlist.id, renameValue)) setRenameOpen(false)
  }

  const handleDelete = (): void => {
    if (!playlist) return
    const id = playlist.id
    setDeleteOpen(false)
    deletePlaylist(id)
    openPlaylist(null)
  }

  const playlistDuration = playlistTracks.reduce(
    (sum, track) => sum + (Number.isFinite(track.duration) ? track.duration : 0),
    0
  )
  const totalPlaylistItems = playlists.reduce((sum, item) => sum + item.trackIds.length, 0)

  // =========================================================================
  // Vue détail d'une playlist
  // =========================================================================
  if (playlist) {
    return (
      <>
        <Box sx={{ height: '100%', overflowY: 'auto', px: { xs: 2.5, md: 4 }, py: 3 }}>
          <Button
            size="small"
            startIcon={<ArrowBackRoundedIcon />}
            onClick={() => openPlaylist(null)}
            sx={{
              minHeight: 36,
              height: 36,
              pl: 1.25,
              pr: 2,
              color: t.textVariant,
              bgcolor: alpha(t.text, 0.05),
              '&:hover': { bgcolor: alpha(t.text, 0.09) }
            }}
          >
            Toutes les playlists
          </Button>

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: { xs: 2.5, md: 3.5 },
              flexWrap: 'wrap',
              mt: 2.5,
              mb: 3
            }}
          >
            <Box
              sx={{
                width: { xs: 132, sm: 164 },
                flexShrink: 0,
                borderRadius: '28px',
                boxShadow: `0 26px 48px -28px ${alpha(t.primary, 0.65)}`
              }}
            >
              <PlaylistArtwork tracks={playlistTracks} />
            </Box>

            <Box sx={{ flex: '1 1 260px', minWidth: 0 }}>
              <Typography variant="overline" sx={{ color: t.primary, fontSize: 11, lineHeight: 1.4 }}>
                Playlist
              </Typography>
              <Typography
                variant="h4"
                title={playlist.name}
                sx={{ fontSize: 'clamp(28px, 3.2vw, 38px)', lineHeight: 1.12, overflowWrap: 'anywhere' }}
              >
                {playlist.name}
              </Typography>
              <Typography variant="body2" sx={{ color: t.textVariant, mt: 0.9 }}>
                {playlistTracks.length > 0
                  ? `${pluralize(playlistTracks.length, 'morceau', 'morceaux')} · ${formatTotalDuration(playlistDuration)}`
                  : 'Aucun morceau pour le moment'}
              </Typography>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mt: 2 }}>
                <Button
                  variant="contained"
                  startIcon={<PlayArrowRoundedIcon />}
                  disabled={playlistTracks.length === 0}
                  onClick={() => {
                    const first = playlistTracks[0]
                    if (first) playFromStart(first, playlistQueue)
                  }}
                >
                  Tout lire
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<PlaylistAddRoundedIcon />}
                  disabled={availableTracks.length === 0}
                  onClick={() => {
                    setAddSelected(new Set())
                    setAddOpen(true)
                  }}
                  sx={{
                    borderColor: alpha(t.primary, 0.32),
                    color: t.primary,
                    bgcolor: alpha(t.primary, 0.08),
                    '&:hover': { bgcolor: alpha(t.primary, 0.16), borderColor: alpha(t.primary, 0.5) },
                    '&.Mui-disabled': { borderColor: alpha(t.text, 0.12), color: alpha(t.textVariant, 0.55) }
                  }}
                >
                  Ajouter des morceaux
                </Button>
                <Tooltip title="Renommer la playlist">
                  <IconButton
                    aria-label="Renommer la playlist"
                    onClick={() => {
                      setRenameValue(playlist.name)
                      setRenameOpen(true)
                    }}
                    sx={{
                      width: 40,
                      height: 40,
                      bgcolor: alpha(t.text, 0.05),
                      color: t.textVariant,
                      '&:hover': { bgcolor: alpha(t.text, 0.1), color: t.text }
                    }}
                  >
                    <EditRoundedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Supprimer la playlist">
                  <IconButton
                    aria-label="Supprimer la playlist"
                    onClick={() => setDeleteOpen(true)}
                    sx={{
                      width: 40,
                      height: 40,
                      bgcolor: alpha(t.text, 0.05),
                      color: t.textVariant,
                      '&:hover': { bgcolor: alpha('#D93025', 0.12), color: '#D93025' }
                    }}
                  >
                    <DeleteOutlineRoundedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            </Box>
          </Box>

          {playlistTracks.length > 0 ? (
            <Box
              sx={{
                borderRadius: '24px',
                bgcolor: alpha(t.surface, 0.88),
                border: `1px solid ${t.outline}`,
                overflow: 'hidden'
              }}
            >
              <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                {playlistTracks.map((track, index) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    index={index}
                    queue={playlistQueue}
                    onRemove={() => removeTrackFromPlaylist(playlist.id, track.id)}
                  />
                ))}
              </Box>
            </Box>
          ) : (
            <Box
              sx={{
                py: 5.5,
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
                  width: 68,
                  height: 68,
                  borderRadius: '22px',
                  bgcolor: t.primaryContainer,
                  color: t.onPrimaryContainer,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mb: 2
                }}
              >
                <QueueMusicRoundedIcon sx={{ fontSize: 32 }} />
              </Box>
              <Typography variant="h6" sx={{ fontWeight: 700, fontSize: 19 }}>
                Cette playlist est vide
              </Typography>
              <Typography variant="body2" sx={{ color: t.textVariant, mt: 0.75, maxWidth: 420, lineHeight: 1.6 }}>
                {tracks.length > 0
                  ? 'Ajoutez des morceaux de votre bibliothèque pour commencer à l’écouter.'
                  : 'Votre bibliothèque est vide. Ajoutez d’abord des morceaux depuis l’onglet Bibliothèque.'}
              </Typography>
              {availableTracks.length > 0 && (
                <Button
                  variant="contained"
                  startIcon={<PlaylistAddRoundedIcon />}
                  onClick={() => {
                    setAddSelected(new Set())
                    setAddOpen(true)
                  }}
                  sx={{ mt: 2.5 }}
                >
                  Ajouter des morceaux
                </Button>
              )}
            </Box>
          )}
        </Box>

        {/* Ajouter des morceaux */}
        <Dialog
          open={addOpen}
          onClose={() => setAddOpen(false)}
          maxWidth="sm"
          fullWidth
          slotProps={{ paper: { sx: DIALOG_PAPER_SX } }}
        >
          <DialogTitle sx={{ pb: 1, pt: 3, px: 3 }}>
            <Typography variant="overline" sx={{ color: t.primary, fontSize: 10.5 }}>
              {playlist.name}
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 800, fontSize: 23, lineHeight: 1.2 }}>
              Ajouter des morceaux
            </Typography>
          </DialogTitle>
          <DialogContent sx={{ px: 3, pb: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                Bibliothèque
              </Typography>
              <Typography variant="caption" sx={{ color: t.textVariant }}>
                {addSelected.size > 0
                  ? `${addSelected.size} sélectionné${addSelected.size > 1 ? 's' : ''}`
                  : `${pluralize(availableTracks.length, 'morceau', 'morceaux')} disponible${availableTracks.length > 1 ? 's' : ''}`}
              </Typography>
            </Box>
            <TrackPicker
              tracks={availableTracks}
              selectedIds={addSelected}
              onToggle={(id) => toggleSelection(setAddSelected, id)}
              emptyMessage={
                tracks.length === 0
                  ? 'Votre bibliothèque est vide. Ajoutez d’abord des morceaux depuis la Bibliothèque.'
                  : 'Tous les morceaux de votre bibliothèque sont déjà dans cette playlist.'
              }
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, pt: 1.5, gap: 1 }}>
            <Button onClick={() => setAddOpen(false)} sx={{ color: t.textVariant }}>
              Annuler
            </Button>
            <Button
              variant="contained"
              disabled={addSelected.size === 0}
              onClick={handleAdd}
              startIcon={<PlaylistAddRoundedIcon />}
            >
              {addSelected.size > 0 ? `Ajouter (${addSelected.size})` : 'Ajouter'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Renommer */}
        <Dialog
          open={renameOpen}
          onClose={() => setRenameOpen(false)}
          maxWidth="xs"
          fullWidth
          slotProps={{ paper: { sx: DIALOG_PAPER_SX } }}
        >
          <DialogTitle sx={{ pb: 1, pt: 3, px: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 800, fontSize: 21, lineHeight: 1.2 }}>
              Renommer la playlist
            </Typography>
          </DialogTitle>
          <DialogContent sx={{ px: 3, pb: 1 }}>
            <TextField
              autoFocus
              fullWidth
              label="Nom de la playlist"
              value={renameValue}
              onChange={(event) => setRenameValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  handleRename()
                }
              }}
              sx={{ ...DIALOG_FIELD_SX, mt: 1.25 }}
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, pt: 1.5, gap: 1 }}>
            <Button onClick={() => setRenameOpen(false)} sx={{ color: t.textVariant }}>
              Annuler
            </Button>
            <Button variant="contained" disabled={!renameValue.trim()} onClick={handleRename}>
              Enregistrer
            </Button>
          </DialogActions>
        </Dialog>

        {/* Supprimer */}
        <Dialog
          open={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          maxWidth="xs"
          fullWidth
          slotProps={{ paper: { sx: DIALOG_PAPER_SX } }}
        >
          <DialogTitle sx={{ pb: 1, pt: 3, px: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 800, fontSize: 21, lineHeight: 1.2 }}>
              Supprimer la playlist ?
            </Typography>
          </DialogTitle>
          <DialogContent sx={{ px: 3, pb: 1 }}>
            <Typography variant="body2" sx={{ color: t.textVariant, lineHeight: 1.6 }}>
              La playlist « {playlist.name} » sera supprimée. Les morceaux restent dans votre
              bibliothèque.
            </Typography>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, pt: 1.5, gap: 1 }}>
            <Button onClick={() => setDeleteOpen(false)} sx={{ color: t.textVariant }}>
              Annuler
            </Button>
            <Button
              variant="contained"
              color="error"
              startIcon={<DeleteOutlineRoundedIcon />}
              onClick={handleDelete}
            >
              Supprimer
            </Button>
          </DialogActions>
        </Dialog>
      </>
    )
  }

  // =========================================================================
  // Vue liste des playlists
  // =========================================================================
  return (
    <>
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
            <Typography variant="overline" sx={{ color: t.primary, fontSize: 11, lineHeight: 1.4 }}>
              Vos sélections
            </Typography>
            <Typography variant="h4" sx={{ fontSize: 32, lineHeight: 1.15 }}>
              Playlists
            </Typography>
            <Typography variant="body2" sx={{ color: t.textVariant, mt: 0.6 }}>
              {playlists.length > 0
                ? `${pluralize(playlists.length, 'playlist')} · ${pluralize(totalPlaylistItems, 'morceau', 'morceaux')}`
                : 'Composez vos propres sélections parmi votre bibliothèque'}
            </Typography>
          </Box>

          <Button
            variant="contained"
            startIcon={<AddRoundedIcon />}
            onClick={openCreateDialog}
            sx={{ height: 42 }}
          >
            Nouvelle playlist
          </Button>
        </Box>

        {playlists.length > 0 ? (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(212px, 1fr))',
              gap: 2
            }}
          >
            {playlists.map((item) => {
              const itemTracks = item.trackIds
                .map((id) => trackById.get(id))
                .filter((track): track is Track => Boolean(track))
              const duration = itemTracks.reduce(
                (sum, track) => sum + (Number.isFinite(track.duration) ? track.duration : 0),
                0
              )
              const queue = itemTracks.map((track) => track.id)
              return (
                <Box
                  key={item.id}
                  sx={{
                    p: 1.5,
                    borderRadius: '28px',
                    bgcolor: alpha(t.surface, 0.88),
                    border: `1px solid ${t.outline}`,
                    display: 'flex',
                    flexDirection: 'column',
                    minWidth: 0,
                    transition: 'transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      borderColor: alpha(t.primary, 0.45),
                      boxShadow: `0 18px 36px -26px ${alpha(t.primary, 0.6)}`
                    }
                  }}
                >
                  <ButtonBase
                    onClick={() => openPlaylist(item.id)}
                    aria-label={`Ouvrir la playlist ${item.name}`}
                    sx={{
                      display: 'block',
                      width: '100%',
                      borderRadius: '24px',
                      overflow: 'hidden',
                      textAlign: 'left',
                      '&:focus-visible': { outline: `2px solid ${t.primary}`, outlineOffset: 2 }
                    }}
                  >
                    <PlaylistArtwork tracks={itemTracks} />
                  </ButtonBase>

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1.25, px: 0.25 }}>
                    <ButtonBase
                      onClick={() => openPlaylist(item.id)}
                      sx={{
                        flex: 1,
                        minWidth: 0,
                        display: 'block',
                        textAlign: 'left',
                        borderRadius: '12px',
                        px: 0.75,
                        py: 0.5,
                        '&:focus-visible': { outline: `2px solid ${t.primary}`, outlineOffset: 2 }
                      }}
                    >
                      <Typography
                        variant="body2"
                        noWrap
                        title={item.name}
                        sx={{ fontWeight: 700, fontSize: 15, color: t.text }}
                      >
                        {item.name}
                      </Typography>
                      <Typography variant="caption" noWrap sx={{ display: 'block', color: t.textVariant }}>
                        {itemTracks.length > 0
                          ? `${pluralize(itemTracks.length, 'morceau', 'morceaux')} · ${formatTotalDuration(duration)}`
                          : 'Playlist vide'}
                      </Typography>
                    </ButtonBase>

                    <Tooltip title={itemTracks.length > 0 ? 'Lire la playlist' : 'Playlist vide'}>
                      <span>
                        <IconButton
                          aria-label={`Lire la playlist ${item.name}`}
                          disabled={itemTracks.length === 0}
                          onClick={() => {
                            const first = itemTracks[0]
                            if (first) playFromStart(first, queue)
                          }}
                          sx={{
                            width: 40,
                            height: 40,
                            bgcolor: itemTracks.length > 0 ? t.primary : alpha(t.text, 0.08),
                            color: itemTracks.length > 0 ? t.onPrimary : t.textVariant,
                            '&:hover': { bgcolor: t.primary, filter: 'brightness(1.06)' },
                            '&.Mui-disabled': {
                              bgcolor: alpha(t.text, 0.06),
                              color: alpha(t.textVariant, 0.5)
                            }
                          }}
                        >
                          <PlayArrowRoundedIcon />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </Box>
                </Box>
              )
            })}
          </Box>
        ) : (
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
                mb: 2
              }}
            >
              <QueueMusicRoundedIcon sx={{ fontSize: 34 }} />
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Créez votre première playlist
            </Typography>
            <Typography variant="body2" sx={{ color: t.textVariant, mt: 0.75, maxWidth: 440, lineHeight: 1.65 }}>
              Rassemblez vos morceaux préférés par envie, par moment ou par ambiance. Choisissez un
              nom, cochez des titres de votre bibliothèque et lancez la lecture.
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddRoundedIcon />}
              onClick={openCreateDialog}
              sx={{ mt: 2.75 }}
            >
              Nouvelle playlist
            </Button>
          </Box>
        )}
      </Box>

      {/* Nouvelle playlist */}
      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        maxWidth="sm"
        fullWidth
        slotProps={{ paper: { sx: DIALOG_PAPER_SX } }}
      >
        <DialogTitle sx={{ pb: 1.25, pt: 3, px: 3 }}>
          <Typography variant="overline" sx={{ color: t.primary, fontSize: 10.5 }}>
            Nouvelle playlist
          </Typography>
          <Typography variant="h6" sx={{ fontWeight: 800, fontSize: 23, lineHeight: 1.2 }}>
            Composez votre sélection
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ px: 3, pb: 1 }}>
          <TextField
            autoFocus
            fullWidth
            label="Nom de la playlist"
            placeholder="Ex. Trajet du matin"
            value={createName}
            onChange={(event) => setCreateName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                if (createName.trim()) handleCreate()
              }
            }}
            sx={{ ...DIALOG_FIELD_SX, mt: 1.25, mb: 2 }}
          />
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              Morceaux de la bibliothèque
            </Typography>
            <Typography variant="caption" sx={{ color: t.textVariant }}>
              {createSelected.size > 0
                ? `${createSelected.size} sélectionné${createSelected.size > 1 ? 's' : ''}`
                : 'Sélection facultative'}
            </Typography>
          </Box>
          <TrackPicker
            tracks={tracks}
            selectedIds={createSelected}
            onToggle={(id) => toggleSelection(setCreateSelected, id)}
            emptyMessage="Votre bibliothèque est vide. Ajoutez d’abord des morceaux depuis la Bibliothèque."
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, pt: 1.5, gap: 1 }}>
          <Button onClick={() => setCreateOpen(false)} sx={{ color: t.textVariant }}>
            Annuler
          </Button>
          <Button
            variant="contained"
            disabled={!createName.trim()}
            onClick={handleCreate}
            startIcon={<AddRoundedIcon />}
          >
            {createSelected.size > 0 ? `Créer (${createSelected.size})` : 'Créer la playlist'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
