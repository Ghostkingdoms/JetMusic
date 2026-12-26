import { useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Box, CssBaseline, Snackbar, ThemeProvider, Typography, alpha, useTheme } from '@mui/material'
import CloudUploadRoundedIcon from '@mui/icons-material/CloudUploadRounded'
import { buildTheme, getTonal } from './theme'
import { usePlayer } from './state/PlayerContext'
import { TopBar } from './components/TopBar'
import { Sidebar } from './components/Sidebar'
import { NowPlaying } from './components/NowPlaying'
import { LibraryView } from './components/LibraryView'
import { PlaylistsView } from './components/PlaylistsView'
import { QueueView } from './components/QueueView'
import { MiniPlayer } from './components/MiniPlayer'

export default function App(): React.JSX.Element {
  const { themeMode } = usePlayer()
  const theme = useMemo(() => buildTheme(themeMode), [themeMode])

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppShell />
    </ThemeProvider>
  )
}

function hasDraggedFiles(event: React.DragEvent): boolean {
  const types = event.dataTransfer?.types
  if (!types) return false
  return Array.from(types).includes('Files')
}

function AppShell(): React.JSX.Element {
  const { view, addPaths, toast, dismissToast, togglePlay } = usePlayer()
  const theme = useTheme()
  const t = getTonal(theme)

  const [dragActive, setDragActive] = useState(false)
  const dragDepthRef = useRef(0)

  // Raccourci clavier : Espace = lecture / pause (hors champs de saisie et boutons).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.code !== 'Space' || event.repeat) return
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, [contenteditable="true"], button, [role="button"], a')) return
      event.preventDefault()
      togglePlay()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [togglePlay])

  const onDragEnter = (event: React.DragEvent<HTMLDivElement>): void => {
    if (!hasDraggedFiles(event)) return
    event.preventDefault()
    dragDepthRef.current += 1
    setDragActive(true)
  }

  const onDragOver = (event: React.DragEvent<HTMLDivElement>): void => {
    if (!hasDraggedFiles(event)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
  }

  const onDragLeave = (event: React.DragEvent<HTMLDivElement>): void => {
    if (!hasDraggedFiles(event)) return
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
    if (dragDepthRef.current === 0) setDragActive(false)
  }

  const onDrop = (event: React.DragEvent<HTMLDivElement>): void => {
    if (!hasDraggedFiles(event)) return
    event.preventDefault()
    dragDepthRef.current = 0
    setDragActive(false)
    const paths: string[] = []
    for (const file of Array.from(event.dataTransfer.files)) {
      try {
        const filePath = window.api.getPathForFile(file)
        if (filePath) paths.push(filePath)
      } catch {
        // Fichier virtuel non résolu : ignoré.
      }
    }
    if (paths.length) void addPaths(paths)
  }

  return (
    <Box
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      sx={{
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: t.bg,
        color: t.text,
        overflow: 'hidden'
      }}
    >
      <TopBar />

      <Box sx={{ flex: 1, minHeight: 0, display: 'flex', pr: 2, pb: 0.5 }}>
        <Sidebar />
        <Box
          component="main"
          sx={{
            flex: 1,
            minWidth: 0,
            minHeight: 0,
            borderRadius: '32px',
            background: t.heroGradient,
            border: `1px solid ${t.outline}`,
            overflow: 'hidden'
          }}
        >
          {view === 'now' && <NowPlaying />}
          {view === 'library' && <LibraryView variant="library" />}
          {view === 'favorites' && <LibraryView variant="favorites" />}
          {view === 'queue' && <QueueView />}
          {view === 'playlists' && <PlaylistsView />}
        </Box>
      </Box>

      <MiniPlayer />

      {dragActive && (
        <Box
          sx={{
            position: 'fixed',
            inset: 0,
            zIndex: 1400,
            bgcolor: alpha(t.bg, 0.78),
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
            p: 4
          }}
        >
          <Box
            sx={{
              px: 6,
              py: 5,
              borderRadius: '32px',
              border: `2px dashed ${t.primary}`,
              bgcolor: alpha(t.surface, 0.94),
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center'
            }}
          >
            <CloudUploadRoundedIcon sx={{ fontSize: 64, color: t.primary }} />
            <Typography variant="h5" sx={{ mt: 1.5, fontWeight: 700 }}>
              Déposez pour ajouter
            </Typography>
            <Typography variant="body2" sx={{ color: t.textVariant, mt: 0.75 }}>
              Fichiers ou dossiers · MP3, M4A, AAC, FLAC, WAV, OGG
            </Typography>
          </Box>
        </Box>
      )}

      <Snackbar
        key={toast?.id ?? 'none'}
        open={Boolean(toast)}
        autoHideDuration={3400}
        onClose={(_, reason) => {
          if (reason !== 'clickaway') dismissToast()
        }}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        sx={{ top: '64px !important' }}
      >
        {toast ? (
          <Alert
            onClose={dismissToast}
            severity={toast.severity}
            variant="filled"
            sx={{ alignItems: 'center', boxShadow: '0 16px 40px -16px rgba(0, 0, 0, 0.55)' }}
          >
            {toast.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </Box>
  )
}
