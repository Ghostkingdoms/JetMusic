import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Box, CssBaseline, IconButton, ThemeProvider, Typography, alpha } from '@mui/material'
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded'
import PauseRoundedIcon from '@mui/icons-material/PauseRounded'
import SkipNextRoundedIcon from '@mui/icons-material/SkipNextRounded'
import SkipPreviousRoundedIcon from '@mui/icons-material/SkipPreviousRounded'
import OpenInFullRoundedIcon from '@mui/icons-material/OpenInFullRounded'
import { CoverArt } from './CoverArt'
import { buildTheme, getTonal } from '../theme'
import type { PinCommand, PinState } from '../../../shared/types'

/** Taille de la carte (la fenêtre fait 192 px avec 14 px de marge transparente autour). */
const CARD_SIZE = 164

function recordTargetIsButton(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest('button'))
}

const pinControlSx = {
  width: 28,
  height: 28,
  color: '#FFFFFF',
  '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.18)' },
  '&.Mui-disabled': { color: 'rgba(255, 255, 255, 0.38)' }
} as const

/**
 * Fenêtre « épingle » : une petite carte toujours au-dessus des autres fenêtres.
 * Seule la pochette est visible ; le HUD (titre + commandes + retour) apparaît au survol.
 */
export function PinApp(): React.JSX.Element {
  const [state, setState] = useState<PinState | null>(null)

  useEffect(() => {
    let active = true
    window.api
      .getPinState()
      .then((initial) => {
        if (active && initial) setState(initial)
      })
      .catch(() => undefined)
    const off = window.api.onPinState((next) => setState(next))
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        window.api.exitPin()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      active = false
      off()
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const themeMode = state?.theme === 'light' ? 'light' : 'dark'
  const theme = useMemo(() => buildTheme(themeMode), [themeMode])
  const t = getTonal(theme)

  const track = state?.track ?? null
  const isPlaying = Boolean(state?.isPlaying)
  const currentTime = state?.currentTime ?? 0
  const duration = state?.duration ?? 0
  const progress = duration > 0 ? Math.max(0, Math.min(100, (currentTime / duration) * 100)) : 0

  const send = (command: PinCommand): void => window.api.sendPinCommand(command)

  // Déplacement de la carte : le processus principal suit le curseur système
  // tant que le pointeur reste capturé (le HUD au survol reste ainsi réactif).
  const draggingRef = useRef(false)
  const endDrag = useCallback((): void => {
    if (!draggingRef.current) return
    draggingRef.current = false
    window.api.endPinDrag()
  }, [])

  useEffect(() => {
    const onBlur = (): void => endDrag()
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('blur', onBlur)
      endDrag()
    }
  }, [endDrag])

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0) return
    if (recordTargetIsButton(event.target)) return
    draggingRef.current = true
    event.currentTarget.setPointerCapture(event.pointerId)
    window.api.startPinDrag()
  }

  const onPointerEnd = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    endDrag()
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box
        className="pin-root"
        data-testid="pin-root"
        sx={{
          width: '100vw',
          height: '100vh',
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          background: 'transparent',
          fontFamily: '"Roboto", "Segoe UI", system-ui, sans-serif'
        }}
      >
        <Box
          className="pin-card"
          data-testid="pin-card"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onLostPointerCapture={endDrag}
          sx={{
            position: 'relative',
            width: CARD_SIZE,
            height: CARD_SIZE,
            borderRadius: '32px',
            overflow: 'hidden',
            bgcolor: t.surfaceHigh,
            border: '1px solid rgba(255, 255, 255, 0.16)',
            boxShadow: '0 18px 38px -12px rgba(0, 0, 0, 0.72)',
            cursor: 'grab'
          }}
        >
          <CoverArt
            coverFile={track?.coverFile ?? null}
            size="100%"
            radius={32}
            iconSize={62}
          />

          <Box
            className="pin-hud"
            data-testid="pin-hud"
            sx={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
              pt: '10px',
              px: '12px',
              pb: '13px',
              color: '#FFFFFF',
              opacity: 0,
              pointerEvents: 'none',
              transition: 'opacity 170ms ease',
              background:
                'linear-gradient(180deg, rgba(0, 0, 0, 0.34) 0%, rgba(0, 0, 0, 0.08) 34%, rgba(0, 0, 0, 0.8) 100%)'
            }}
          >
            <IconButton
              size="small"
              aria-label="Revenir à la fenêtre principale"
              data-testid="pin-restore"
              onClick={() => window.api.exitPin()}
              sx={{
                position: 'absolute',
                top: 8,
                right: 8,
                width: 30,
                height: 30,
                bgcolor: 'rgba(0, 0, 0, 0.42)',
                color: '#FFFFFF',
                backdropFilter: 'blur(8px)',
                '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.62)' }
              }}
            >
              <OpenInFullRoundedIcon sx={{ fontSize: 16 }} />
            </IconButton>

            <Typography
              variant="body2"
              noWrap
              title={track?.title}
              sx={{ fontWeight: 700, fontSize: 13, lineHeight: 1.25, pr: 3.5, textShadow: '0 1px 6px rgba(0,0,0,0.5)' }}
            >
              {track ? track.title : 'Aucune lecture'}
            </Typography>
            <Typography
              variant="caption"
              noWrap
              title={track?.artist}
              sx={{ display: 'block', mb: 0.75, fontSize: 10.5, color: 'rgba(255, 255, 255, 0.8)' }}
            >
              {track ? track.artist : 'Choisissez un morceau'}
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.75 }}>
              <IconButton
                size="small"
                aria-label="Morceau précédent"
                disabled={!track}
                onClick={() => send('previous')}
                sx={pinControlSx}
              >
                <SkipPreviousRoundedIcon sx={{ fontSize: 22 }} />
              </IconButton>
              <IconButton
                size="small"
                aria-label={isPlaying ? 'Pause' : 'Lecture'}
                disabled={!track}
                onClick={() => send('toggle-play')}
                sx={{
                  width: 36,
                  height: 36,
                  bgcolor: t.primary,
                  color: t.onPrimary,
                  '&:hover': { bgcolor: t.primary, filter: 'brightness(1.06)' },
                  '&.Mui-disabled': {
                    bgcolor: alpha('#FFFFFF', 0.24),
                    color: alpha('#FFFFFF', 0.55)
                  }
                }}
              >
                {isPlaying ? <PauseRoundedIcon sx={{ fontSize: 20 }} /> : <PlayArrowRoundedIcon sx={{ fontSize: 22 }} />}
              </IconButton>
              <IconButton
                size="small"
                aria-label="Morceau suivant"
                disabled={!track}
                onClick={() => send('next')}
                sx={pinControlSx}
              >
                <SkipNextRoundedIcon sx={{ fontSize: 22 }} />
              </IconButton>
            </Box>

            <Box
              data-testid="pin-progress"
              role="progressbar"
              aria-label="Progression de la lecture"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress)}
              sx={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: 3,
                bgcolor: 'rgba(255, 255, 255, 0.24)'
              }}
            >
              <Box
                sx={{
                  height: '100%',
                  width: `${progress}%`,
                  bgcolor: t.primary,
                  transition: 'width 240ms linear'
                }}
              />
            </Box>
          </Box>
        </Box>
      </Box>
    </ThemeProvider>
  )
}
