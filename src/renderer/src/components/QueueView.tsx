import { useMemo, useRef, useState } from 'react'
import { Box, Button, IconButton, Tooltip, Typography, alpha, useTheme } from '@mui/material'
import DragIndicatorRoundedIcon from '@mui/icons-material/DragIndicatorRounded'
import GraphicEqRoundedIcon from '@mui/icons-material/GraphicEqRounded'
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import QueueMusicRoundedIcon from '@mui/icons-material/QueueMusicRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import { CoverArt } from './CoverArt'
import { TrackActionsMenu } from './TrackActionsMenu'
import type { Track } from '../../../shared/types'
import { usePlayer } from '../state/PlayerContext'
import { formatTime, formatTotalDuration, pluralize } from '../lib/format'
import { getTonal } from '../theme'

export function QueueView(): React.JSX.Element {
  const {
    queue,
    tracks,
    currentTrack,
    isPlaying,
    playTrack,
    playFromStart,
    removeFromQueue,
    moveInQueue,
    clearQueue,
    fillQueueFromLibrary
  } = usePlayer()
  const theme = useTheme()
  const t = getTonal(theme)

  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dropTarget, setDropTargetState] = useState<{ index: number; position: 'before' | 'after' } | null>(null)
  const dragIndexRef = useRef<number | null>(null)
  const dropTargetRef = useRef<{ index: number; position: 'before' | 'after' } | null>(null)

  const setDropTarget = (target: { index: number; position: 'before' | 'after' } | null): void => {
    dropTargetRef.current = target
    setDropTargetState(target)
  }

  const trackById = useMemo(() => new Map(tracks.map((track) => [track.id, track])), [tracks])
  const items = useMemo<{ track: Track; position: number }[]>(() => {
    const result: { track: Track; position: number }[] = []
    queue.forEach((id, position) => {
      const track = trackById.get(id)
      if (track) result.push({ track, position })
    })
    return result
  }, [queue, trackById])

  const totalDuration = useMemo(
    () => items.reduce((sum, entry) => sum + (Number.isFinite(entry.track.duration) ? entry.track.duration : 0), 0),
    [items]
  )

  const resetDrag = (): void => {
    dragIndexRef.current = null
    setDragIndex(null)
    setDropTarget(null)
  }

  const currentOutsideQueue = currentTrack ? !queue.includes(currentTrack.id) : false

  return (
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
            À suivre
          </Typography>
          <Typography variant="h4" sx={{ fontSize: 32, lineHeight: 1.15 }}>
            File d’attente
          </Typography>
          <Typography variant="body2" sx={{ color: t.textVariant, mt: 0.6 }}>
            {items.length > 0
              ? `${pluralize(items.length, 'morceau', 'morceaux')} · ${formatTotalDuration(totalDuration)}`
              : 'Aucun morceau dans la file'}
          </Typography>
        </Box>

        {items.length > 0 && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
            <Button
              variant="outlined"
              startIcon={<DeleteOutlineRoundedIcon />}
              onClick={clearQueue}
              sx={{
                height: 42,
                borderColor: alpha(t.text, 0.2),
                color: t.textVariant,
                '&:hover': { borderColor: alpha(t.text, 0.36), bgcolor: alpha(t.text, 0.05), color: t.text }
              }}
            >
              Vider la file
            </Button>
            <Button
              variant="contained"
              startIcon={<PlayArrowRoundedIcon />}
              onClick={() => {
                const first = items[0]?.track
                if (first) playFromStart(first, queue)
              }}
              sx={{ height: 42 }}
            >
              Tout lire
            </Button>
          </Box>
        )}
      </Box>

      {currentOutsideQueue && currentTrack && (
        <Box
          sx={{
            mb: 2,
            p: 1.5,
            pl: 1.75,
            borderRadius: '20px',
            bgcolor: alpha(t.primary, 0.09),
            border: `1px solid ${alpha(t.primary, 0.24)}`,
            display: 'flex',
            alignItems: 'center',
            gap: 1.5
          }}
        >
          <CoverArt coverFile={currentTrack.coverFile} size={42} radius={12} iconSize={20} />
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography
              variant="overline"
              sx={{ display: 'block', color: t.primary, fontSize: 10, lineHeight: 1.3 }}
            >
              En cours · hors file
            </Typography>
            <Typography variant="body2" noWrap title={currentTrack.title} sx={{ fontWeight: 600 }}>
              {currentTrack.title}
            </Typography>
          </Box>
        </Box>
      )}

      {items.length > 0 ? (
        <>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1.25, px: 1, color: t.textVariant }}>
            <DragIndicatorRoundedIcon sx={{ fontSize: 17 }} />
            <Typography variant="caption" sx={{ color: t.textVariant }}>
              Glissez-déposez les morceaux pour changer l’ordre de lecture.
            </Typography>
          </Box>
          <Box
            data-testid="queue-list"
            sx={{
              borderRadius: '24px',
              bgcolor: alpha(t.surface, 0.88),
              border: `1px solid ${t.outline}`,
              overflow: 'hidden'
            }}
          >
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
              {items.map(({ track }, index) => {
                const isCurrent = currentTrack?.id === track.id
                const isDragging = dragIndex === index
                const isDropTarget =
                  dragIndex !== null &&
                  dragIndex !== index &&
                  dropTarget !== null &&
                  dropTarget.index === index
                return (
                  <Box
                    component="li"
                    key={track.id}
                    className="queue-row"
                    data-track-id={track.id}
                    data-index={index}
                    data-drop-target={isDropTarget ? (dropTarget?.position ?? 'before') : undefined}
                    draggable
                    onDragStart={(event) => {
                      dragIndexRef.current = index
                      setDragIndex(index)
                      setDropTarget({ index, position: 'before' })
                      event.dataTransfer.effectAllowed = 'move'
                      event.dataTransfer.setData('text/plain', String(index))
                      event.dataTransfer.setData('application/x-jetmusic-queue-index', String(index))
                    }}
                    onDragOver={(event) => {
                      if (dragIndexRef.current === null) return
                      event.preventDefault()
                      event.dataTransfer.dropEffect = 'move'
                      const rect = event.currentTarget.getBoundingClientRect()
                      const position: 'before' | 'after' =
                        event.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
                      const previous = dropTargetRef.current
                      if (previous?.index !== index || previous.position !== position) {
                        setDropTarget({ index, position })
                      }
                    }}
                    onDrop={(event) => {
                      event.preventDefault()
                      const raw =
                        event.dataTransfer.getData('application/x-jetmusic-queue-index') ||
                        event.dataTransfer.getData('text/plain')
                      const fallback = raw !== '' ? Number(raw) : NaN
                      const from = dragIndexRef.current ?? (Number.isInteger(fallback) ? fallback : null)
                      const target = dropTargetRef.current
                      if (from !== null && from >= 0 && from < items.length) {
                        // `insertAt` est la frontière d'insertion dans la liste AVANT retrait ;
                        // on la convertit en index final après retrait du morceau déplacé.
                        const insertAt = target
                          ? target.position === 'before'
                            ? target.index
                            : target.index + 1
                          : null
                        if (insertAt !== null) {
                          const finalIndex = from < insertAt ? insertAt - 1 : insertAt
                          if (finalIndex !== from && finalIndex >= 0 && finalIndex < items.length) {
                            moveInQueue(from, finalIndex)
                          }
                        }
                      }
                      resetDrag()
                    }}
                    onDragEnd={resetDrag}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      pr: 1,
                      minHeight: 68,
                      opacity: isDragging ? 0.5 : 1,
                      bgcolor: isCurrent ? alpha(t.primary, theme.palette.mode === 'dark' ? 0.1 : 0.12) : 'transparent',
                      boxShadow: isDropTarget
                        ? `inset 0 ${dropTarget?.position === 'after' ? '-2px' : '2px'} 0 0 ${t.primary}`
                        : 'none',
                      transition: 'background-color 120ms ease, opacity 120ms ease, box-shadow 100ms ease',
                      '& + &': { borderTop: `1px solid ${alpha(t.text, 0.06)}` },
                      '&:hover': {
                        bgcolor: isCurrent ? alpha(t.primary, 0.16) : alpha(t.text, 0.05),
                        '.queue-cover-overlay': { opacity: 1 }
                      }
                    }}
                  >
                    <Box
                      component="span"
                      aria-hidden
                      title="Glisser pour réorganiser"
                      sx={{
                        width: 34,
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: t.textVariant,
                        cursor: 'grab',
                        '&:active': { cursor: 'grabbing' }
                      }}
                    >
                      <DragIndicatorRoundedIcon sx={{ fontSize: 20 }} />
                    </Box>

                    <Box
                      role="button"
                      tabIndex={0}
                      aria-label={`${isCurrent && isPlaying ? 'Mettre en pause' : 'Lire'} ${track.title} — ${track.artist}`}
                      onClick={() => playTrack(track.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          playTrack(track.id)
                        }
                      }}
                      sx={{
                        flex: 1,
                        minWidth: 0,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1.5,
                        py: 1.2,
                        pr: 1,
                        cursor: 'pointer',
                        '&:focus-visible': {
                          outline: `2px solid ${t.primary}`,
                          outlineOffset: -2,
                          borderRadius: '14px'
                        }
                      }}
                    >
                      <Box
                        sx={{
                          width: 24,
                          flexShrink: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: isCurrent ? t.primary : t.textVariant,
                          fontSize: 13,
                          fontWeight: 500,
                          fontVariantNumeric: 'tabular-nums'
                        }}
                      >
                        {isCurrent ? <GraphicEqRoundedIcon sx={{ fontSize: 20 }} /> : index + 1}
                      </Box>

                      <Box sx={{ position: 'relative', flexShrink: 0 }}>
                        <CoverArt coverFile={track.coverFile} size={44} radius={12} iconSize={22} />
                        <Box
                          className="queue-cover-overlay"
                          sx={{
                            position: 'absolute',
                            inset: 0,
                            borderRadius: '12px',
                            bgcolor: 'rgba(0, 0, 0, 0.42)',
                            color: '#FFFFFF',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            opacity: 0,
                            transition: 'opacity 120ms ease'
                          }}
                        >
                          <PlayArrowRoundedIcon sx={{ fontSize: 24 }} />
                        </Box>
                      </Box>

                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          variant="body2"
                          noWrap
                          title={track.title}
                          sx={{ fontWeight: 600, fontSize: 14.5, color: isCurrent ? t.primary : t.text }}
                        >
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

                      <Box sx={{ display: { xs: 'none', lg: 'block' }, width: 170, flexShrink: 0, pr: 1 }}>
                        <Typography
                          variant="caption"
                          noWrap
                          title={track.album || undefined}
                          sx={{ display: 'block', color: t.textVariant }}
                        >
                          {track.album || '—'}
                        </Typography>
                      </Box>

                      <Box
                        component="span"
                        sx={{
                          width: 48,
                          flexShrink: 0,
                          textAlign: 'right',
                          fontSize: 13,
                          color: t.textVariant,
                          fontVariantNumeric: 'tabular-nums'
                        }}
                      >
                        {formatTime(track.duration)}
                      </Box>
                    </Box>

                    <Tooltip title="Retirer de la file d’attente">
                      <IconButton
                        size="small"
                        aria-label={`Retirer ${track.title} de la file d’attente`}
                        onClick={() => removeFromQueue(track.id)}
                        sx={{
                          color: t.textVariant,
                          '&:hover': { bgcolor: alpha(t.text, 0.08), color: t.text }
                        }}
                      >
                        <CloseRoundedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <TrackActionsMenu track={track} />
                  </Box>
                )
              })}
            </Box>
          </Box>
        </>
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
              mb: 2,
              '& svg': { fontSize: 34 }
            }}
          >
            <QueueMusicRoundedIcon />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Votre file d’attente est vide
          </Typography>
          <Typography variant="body2" sx={{ color: t.textVariant, mt: 0.75, maxWidth: 440, lineHeight: 1.65 }}>
            Ajoutez des morceaux avec le menu ⋮ de la bibliothèque, ou remplissez la file avec toute
            votre collection pour en réorganiser l’ordre par glisser-déposer. Sans file explicite,
            la bibliothèque est lue dans son ordre habituel.
          </Typography>
          <Button
            variant="contained"
            startIcon={<QueueMusicRoundedIcon />}
            disabled={tracks.length === 0}
            onClick={fillQueueFromLibrary}
            sx={{ mt: 2.75 }}
          >
            Remplir avec la bibliothèque
          </Button>
        </Box>
      )}
    </Box>
  )
}
