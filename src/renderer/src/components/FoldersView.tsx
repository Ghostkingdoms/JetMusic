import { useMemo, useState } from 'react'
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
  alpha,
  useTheme
} from '@mui/material'
import FolderRoundedIcon from '@mui/icons-material/FolderRounded'
import FolderOpenRoundedIcon from '@mui/icons-material/FolderOpenRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import BackupRoundedIcon from '@mui/icons-material/BackupRounded'
import RestoreRoundedIcon from '@mui/icons-material/RestoreRounded'
import { usePlayer } from '../state/PlayerContext'
import { pluralize } from '../lib/format'
import { getTonal } from '../theme'

const DANGER = '#D93025'

function folderName(path: string): string {
  const trimmed = path.replace(/[\\/]+$/, '')
  const parts = trimmed.split(/[\\/]/).filter(Boolean)
  return parts[parts.length - 1] ?? path
}

export function FoldersView(): React.JSX.Element {
  const {
    folders,
    tracks,
    adding,
    addFolder,
    removeFolder,
    exportBackup,
    importBackup
  } = usePlayer()
  const theme = useTheme()
  const t = getTonal(theme)

  const [folderToRemove, setFolderToRemove] = useState<string | null>(null)
  const [removing, setRemoving] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [importing, setImporting] = useState(false)
  const [exporting, setExporting] = useState(false)

  const folderCounts = useMemo(() => {
    const counts = new Map<string, number>()
    const entries = folders.map((folder) => ({
      folder,
      key: folder.replace(/[\\/]+$/, '').toLowerCase()
    }))
    for (const folder of folders) counts.set(folder, 0)
    for (const track of tracks) {
      const fileKey = track.path.toLowerCase()
      for (const entry of entries) {
        if (
          fileKey === entry.key ||
          fileKey.startsWith(`${entry.key}\\`) ||
          fileKey.startsWith(`${entry.key}/`)
        ) {
          counts.set(entry.folder, (counts.get(entry.folder) ?? 0) + 1)
          break
        }
      }
    }
    return counts
  }, [folders, tracks])

  const removeCount = folderToRemove ? (folderCounts.get(folderToRemove) ?? 0) : 0

  const confirmRemove = async (): Promise<void> => {
    if (!folderToRemove) return
    setRemoving(true)
    const ok = await removeFolder(folderToRemove)
    setRemoving(false)
    if (ok) setFolderToRemove(null)
  }

  const confirmImport = async (): Promise<void> => {
    setImportOpen(false)
    setImporting(true)
    const ok = await importBackup()
    if (!ok) setImporting(false)
  }

  const handleExport = async (): Promise<void> => {
    setExporting(true)
    await exportBackup()
    setExporting(false)
  }

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Box
        data-testid="folders-header"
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
          <Typography variant="overline" sx={{ color: t.primary, fontSize: 11, lineHeight: 1.4 }}>
            Sources de musique
          </Typography>
          <Typography variant="h4" sx={{ fontSize: 32, lineHeight: 1.15 }}>
            Dossiers
          </Typography>
          <Typography variant="body2" sx={{ color: t.textVariant, mt: 0.6 }}>
            {folders.length > 0
              ? `${pluralize(folders.length, 'dossier', 'dossiers')} · ${pluralize(tracks.length, 'morceau', 'morceaux')}`
              : `Aucun dossier · ${pluralize(tracks.length, 'morceau', 'morceaux')} dans la bibliothèque`}
          </Typography>
        </Box>
        <Button
          variant="contained"
          disabled={adding}
          onClick={() => void addFolder()}
          startIcon={adding ? <CircularProgress size={18} color="inherit" /> : <FolderOpenRoundedIcon />}
          sx={{ height: 42 }}
        >
          {adding ? 'Analyse en cours…' : 'Ajouter un dossier'}
        </Button>
      </Box>

      <Box
        data-testid="folders-scroll"
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          px: { xs: 2.5, md: 4 },
          pb: 3.25
        }}
      >
        {folders.length > 0 ? (
          <Box
            data-testid="folders-list"
            sx={{
              borderRadius: '24px',
              bgcolor: alpha(t.surface, 0.88),
              border: `1px solid ${t.outline}`,
              overflow: 'hidden'
            }}
          >
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
              {folders.map((folder) => {
                const count = folderCounts.get(folder) ?? 0
                return (
                  <Box
                    component="li"
                    key={folder}
                    data-testid="folder-row"
                    data-folder={folder}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.75,
                      px: 2.25,
                      py: 1.6,
                      '& + &': { borderTop: `1px solid ${alpha(t.text, 0.06)}` },
                      '&:hover': { bgcolor: alpha(t.text, 0.04) }
                    }}
                  >
                    <Box
                      sx={{
                        width: 46,
                        height: 46,
                        flexShrink: 0,
                        borderRadius: '14px',
                        bgcolor: t.primaryContainer,
                        color: t.onPrimaryContainer,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <FolderRoundedIcon sx={{ fontSize: 24 }} />
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body2" noWrap title={folder} sx={{ fontWeight: 700, fontSize: 14.5 }}>
                        {folderName(folder)}
                      </Typography>
                      <Typography
                        variant="caption"
                        title={folder}
                        sx={{
                          display: 'block',
                          color: t.textVariant,
                          overflowWrap: 'anywhere',
                          userSelect: 'text',
                          lineHeight: 1.5
                        }}
                      >
                        {folder}
                      </Typography>
                    </Box>
                    <Typography
                      variant="caption"
                      sx={{
                        flexShrink: 0,
                        color: t.textVariant,
                        fontWeight: 600,
                        fontVariantNumeric: 'tabular-nums',
                        display: { xs: 'none', sm: 'block' }
                      }}
                    >
                      {pluralize(count, 'morceau', 'morceaux')}
                    </Typography>
                    <Button
                      variant="outlined"
                      size="small"
                      aria-label={`Retirer le dossier ${folderName(folder)}`}
                      onClick={() => setFolderToRemove(folder)}
                      startIcon={<DeleteOutlineRoundedIcon />}
                      sx={{
                        flexShrink: 0,
                        borderColor: alpha(t.text, 0.2),
                        color: t.textVariant,
                        '&:hover': { borderColor: DANGER, color: DANGER, bgcolor: alpha(DANGER, 0.08) }
                      }}
                    >
                      Retirer
                    </Button>
                  </Box>
                )
              })}
            </Box>
          </Box>
        ) : (
          <Box
            data-testid="folders-empty"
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
              <FolderRoundedIcon />
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Aucun dossier ajouté
            </Typography>
            <Typography variant="body2" sx={{ color: t.textVariant, mt: 0.75, maxWidth: 430, lineHeight: 1.65 }}>
              Ajoutez un dossier contenant vos fichiers audio pour le retrouver ici. Vous pourrez le
              retirer de la bibliothèque à tout moment, sans supprimer vos fichiers.
            </Typography>
          </Box>
        )}

        <Box
          data-testid="backup-card"
          sx={{
            mt: 2.5,
            p: 2.5,
            borderRadius: '24px',
            bgcolor: alpha(t.surface, 0.88),
            border: `1px solid ${t.outline}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 2
          }}
        >
          <Box sx={{ flex: '1 1 280px', minWidth: 0 }}>
            <Typography variant="overline" sx={{ color: t.primary, fontSize: 10.5, lineHeight: 1.4 }}>
              Sécurité des données
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 700, fontSize: 18 }}>
              Sauvegarde de votre musique
            </Typography>
            <Typography variant="body2" sx={{ color: t.textVariant, mt: 0.5, lineHeight: 1.6 }}>
              La bibliothèque, les favoris, les playlists et les réglages sont enregistrés dans
              {' '}%APPDATA%\JetMusic avec des copies horodatées automatiques. Exportez une sauvegarde
              pour la conserver ailleurs, ou importez-en une pour restaurer vos données.
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
            <Button
              variant="outlined"
              disabled={exporting || importing}
              onClick={() => void handleExport()}
              startIcon={exporting ? <CircularProgress size={16} color="inherit" /> : <BackupRoundedIcon />}
              data-testid="backup-export"
              sx={{
                height: 40,
                borderColor: alpha(t.text, 0.22),
                color: t.text,
                '&:hover': { borderColor: t.primary, bgcolor: alpha(t.primary, 0.08) }
              }}
            >
              Exporter
            </Button>
            <Button
              variant="outlined"
              disabled={importing || exporting}
              onClick={() => setImportOpen(true)}
              startIcon={importing ? <CircularProgress size={16} color="inherit" /> : <RestoreRoundedIcon />}
              data-testid="backup-import"
              sx={{
                height: 40,
                borderColor: alpha(t.text, 0.22),
                color: t.text,
                '&:hover': { borderColor: t.primary, bgcolor: alpha(t.primary, 0.08) }
              }}
            >
              Importer
            </Button>
          </Box>
        </Box>
      </Box>

      <Dialog
        open={folderToRemove !== null}
        onClose={() => {
          if (!removing) setFolderToRemove(null)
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
        <Box data-testid="remove-folder-dialog">
          <DialogTitle sx={{ pt: 3, pb: 1, px: 3 }}>
            <Typography variant="overline" sx={{ color: DANGER, fontSize: 10.5 }}>
              Retirer un dossier
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 800, fontSize: 22, lineHeight: 1.25 }}>
              Retirer ce dossier ?
            </Typography>
          </DialogTitle>
          <DialogContent sx={{ px: 3, pb: 1 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere', userSelect: 'text' }}>
              {folderToRemove}
            </Typography>
            <Typography variant="body2" sx={{ color: t.textVariant, mt: 1.25, lineHeight: 1.65 }}>
              {removeCount > 0
                ? `${pluralize(removeCount, 'morceau', 'morceaux')} de ce dossier seront retirés de la bibliothèque, des favoris, des playlists et de la file d’attente.`
                : 'Ce dossier sera retiré de la liste des dossiers de musique.'}{' '}
              Aucun fichier ne sera supprimé de votre disque.
            </Typography>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, pt: 1.5, gap: 0.5 }}>
            <Button disabled={removing} onClick={() => setFolderToRemove(null)}>
              Annuler
            </Button>
            <Button
              variant="contained"
              disabled={removing}
              onClick={() => void confirmRemove()}
              startIcon={removing ? <CircularProgress size={16} color="inherit" /> : <DeleteOutlineRoundedIcon />}
              sx={{
                bgcolor: DANGER,
                color: '#FFFFFF',
                '&:hover': { bgcolor: DANGER, filter: 'brightness(1.08)' }
              }}
            >
              Retirer le dossier
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog
        open={importOpen}
        onClose={() => {
          if (!importing) setImportOpen(false)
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
        <Box data-testid="import-backup-dialog">
          <DialogTitle sx={{ pt: 3, pb: 1, px: 3 }}>
            <Typography variant="overline" sx={{ color: t.primary, fontSize: 10.5 }}>
              Restauration
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 800, fontSize: 22, lineHeight: 1.25 }}>
              Importer une sauvegarde ?
            </Typography>
          </DialogTitle>
          <DialogContent sx={{ px: 3, pb: 1 }}>
            <Typography variant="body2" sx={{ color: t.textVariant, lineHeight: 1.65 }}>
              La bibliothèque, les favoris, les playlists et les réglages actuels seront remplacés par
              le contenu de la sauvegarde. Une copie de sécurité de vos données actuelles est conservée
              automatiquement dans le dossier backups.
            </Typography>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, pt: 1.5, gap: 0.5 }}>
            <Button disabled={importing} onClick={() => setImportOpen(false)}>
              Annuler
            </Button>
            <Button
              variant="contained"
              disabled={importing}
              onClick={() => void confirmImport()}
              startIcon={<RestoreRoundedIcon />}
            >
              Importer
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  )
}
