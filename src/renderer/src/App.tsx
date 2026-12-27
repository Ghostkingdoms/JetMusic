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
import { FoldersView } from './components/FoldersView'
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
  const {
    view,
    currentTrack,
    addPaths,
    toast,
    dismissToast,
    togglePlay,
    seekBy,
    toggleLyrics,
    toggleShuffle,
    cycleRepeat
  } = usePlayer()
  const theme = useTheme()
  const t = getTonal(theme)

  const [dragActive, setDragActive] = useState(false)
  const dragDepthRef = useRef(0)

  // Raccourcis clavier de l'écran Lecture :
  // Espace = lecture/pause, ←/→ = ±5 s (maintenir pour répéter), L = paroles,
  // A = aléatoire, R = répétition. Espace reste global hors champs de saisie.
  useEffect(() => {
    let holdDirection: -1 | 1 | null = null
    let holdDelay: number | null = null
    let holdInterval: number | null = null

    const stopHold = (): void => {
      if (holdDelay !== null) {
        window.clearTimeout(holdDelay)
        holdDelay = null
      }
      if (holdInterval !== null) {
        window.clearInterval(holdInterval)
        holdInterval = null
      }
      holdDirection = null
    }

    const isEditableTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false
      return Boolean(
        target.closest(
          'input, textarea, select, [contenteditable="true"], [contenteditable=""], [role="textbox"], [role="slider"]'
        )
      )
    }

    const hasBlockingOverlay = (): boolean =>
      Boolean(document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]'))

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.target
      const editable = isEditableTarget(target)
      const isSpace = event.code === 'Space' || event.key === ' '

      if (isSpace) {
        if (event.repeat) return
        if (view === 'now') {
          if (editable || hasBlockingOverlay()) return
        } else if (
          target instanceof HTMLElement &&
          target.closest('input, textarea, [contenteditable="true"], button, [role="button"], a')
        ) {
          return
        }
        event.preventDefault()
        togglePlay()
        return
      }

      if (view !== 'now' || editable || hasBlockingOverlay()) return
      const key = event.key

      if (key === 'ArrowLeft' || key === 'ArrowRight') {
        const direction: -1 | 1 = key === 'ArrowRight' ? 1 : -1
        if (event.repeat && holdDirection === direction) {
          event.preventDefault()
          return
        }
        event.preventDefault()
        stopHold()
        holdDirection = direction
        seekBy(direction * 5)
        holdDelay = window.setTimeout(() => {
          holdDelay = null
          if (holdDirection !== direction) return
          holdInterval = window.setInterval(() => {
            if (holdDirection === direction) seekBy(direction * 5)
          }, 150)
        }, 350)
        return
      }

      if (event.repeat) return

      if (key === 'l' || key === 'L') {
        if (!currentTrack) return
        event.preventDefault()
        toggleLyrics()
        return
      }
      if (key === 'a' || key === 'A') {
        event.preventDefault()
        toggleShuffle()
        return
      }
      if (key === 'r' || key === 'R') {
        event.preventDefault()
        cycleRepeat()
      }
    }

    const onKeyUp = (event: KeyboardEvent): void => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      const direction: -1 | 1 = event.key === 'ArrowRight' ? 1 : -1
      if (holdDirection === direction) {
        event.preventDefault()
        stopHold()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', stopHold)
    return () => {
      stopHold()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', stopHold)
    }
  }, [view, currentTrack, togglePlay, seekBy, toggleLyrics, toggleShuffle, cycleRepeat])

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
          {view === 'folders' && <FoldersView />}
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
