import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  TextField,
  Tooltip,
  Typography,
  alpha,
  useTheme
} from '@mui/material'
import EditRoundedIcon from '@mui/icons-material/EditRounded'
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded'
import LyricsRoundedIcon from '@mui/icons-material/LyricsRounded'
import { usePlayer } from '../state/PlayerContext'
import { getTonal } from '../theme'
import { HERO_TITLE_SX } from '../lib/typography'
import type { LyricsLine, LyricsResult, Track } from '../../../shared/types'

interface LyricsPanelProps {
  track: Track
  isDark: boolean
}

const EMPTY_LINES: LyricsLine[] = []

function formatLrcTimestamp(time: number): string {
  const totalCs = Math.round(Math.max(0, time) * 100)
  const cs = totalCs % 100
  const totalSeconds = Math.floor(totalCs / 100)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(cs).padStart(2, '0')}`
}

function resultToText(result: LyricsResult | null): string {
  if (!result) return ''
  if (result.raw != null) return result.raw
  if (result.source === 'none' || result.instrumental) return ''
  return result.lines
    .map((line) => (line.time != null ? `[${formatLrcTimestamp(line.time)}] ${line.text}` : line.text))
    .join('\n')
}

function sourceLabel(result: LyricsResult | null): string {
  if (!result) return ''
  const base =
    result.source === 'manual'
      ? 'Paroles manuelles'
      : result.source === 'embedded'
        ? 'Intégrées au fichier'
        : result.source === 'lrclib'
          ? 'LRCLIB'
          : result.source === 'musixmatch'
            ? 'Musixmatch'
            : ''
  if (!base) return ''
  return result.synced ? `${base} · synchronisées` : base
}

export function LyricsPanel({ track, isDark }: LyricsPanelProps): React.JSX.Element {
  const { currentTime, seek, notify } = usePlayer()
  const theme = useTheme()
  const t = getTonal(theme)

  const [lyrics, setLyrics] = useState<LyricsResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [editorOpen, setEditorOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)

  const scrollRef = useRef<HTMLDivElement | null>(null)
  const activeLineRef = useRef<HTMLDivElement | null>(null)

  const load = useCallback(
    async (refresh: boolean) => {
      setLoading(true)
      try {
        const result = await window.api.getLyrics(track.id, { refresh })
        setLyrics(result)
      } catch (error) {
        console.error('[JetMusic] getLyrics', error)
        setLyrics({
          source: 'none',
          synced: false,
          lines: [],
          message: 'Impossible de charger les paroles de ce morceau.'
        })
      } finally {
        setLoading(false)
      }
    },
    [track.id]
  )

  useEffect(() => {
    setLyrics(null)
    void load(false)
  }, [load])

  const lines = lyrics?.lines ?? EMPTY_LINES
  const synced = Boolean(lyrics?.synced)

  const activeIndex = useMemo(() => {
    if (!synced || !lyrics) return -1
    let index = -1
    for (let i = 0; i < lyrics.lines.length; i += 1) {
      const time = lyrics.lines[i].time
      if (time == null) continue
      if (time <= currentTime + 0.1) index = i
      else break
    }
    return index
  }, [lyrics, synced, currentTime])

  useEffect(() => {
    if (!synced || activeIndex < 0) return
    const container = scrollRef.current
    const element = activeLineRef.current
    if (!container || !element) return
    const containerRect = container.getBoundingClientRect()
    const elementRect = element.getBoundingClientRect()
    const target =
      container.scrollTop + (elementRect.top - containerRect.top) - container.clientHeight / 2 + elementRect.height / 2
    try {
      container.scrollTo({ top: Math.max(0, target), behavior: 'smooth' })
    } catch {
      container.scrollTop = Math.max(0, target)
    }
  }, [activeIndex, synced, lyrics])

  const openEditor = (): void => {
    setDraft(resultToText(lyrics))
    setEditorOpen(true)
  }

  const handleSave = async (): Promise<void> => {
    if (!draft.trim() || saving) return
    setSaving(true)
    try {
      const result = await window.api.saveManualLyrics(track.id, draft)
      setLyrics(result)
      setEditorOpen(false)
      notify('Paroles enregistrées.', 'success')
    } catch (error) {
      console.error('[JetMusic] saveManualLyrics', error)
      notify('Impossible d’enregistrer les paroles.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleClearManual = async (): Promise<void> => {
    if (saving) return
    setSaving(true)
    // On ferme l'éditeur tout de suite : le panneau affiche un chargement pendant
    // que les paroles d'origine (intégrées ou en ligne) sont recherchées à nouveau.
    setEditorOpen(false)
    setLyrics(null)
    setLoading(true)
    try {
      const result = await window.api.clearManualLyrics(track.id)
      setLyrics(result)
      notify('Paroles manuelles supprimées.', 'info')
    } catch (error) {
      console.error('[JetMusic] clearManualLyrics', error)
      notify('Impossible de supprimer les paroles manuelles.', 'error')
      try {
        const fallback = await window.api.getLyrics(track.id)
        setLyrics(fallback)
      } catch {
        setLyrics({
          source: 'none',
          synced: false,
          lines: [],
          message: 'Impossible de charger les paroles de ce morceau.'
        })
      }
    } finally {
      setLoading(false)
      setSaving(false)
    }
  }

  const overlineColor = isDark ? 'rgba(242, 249, 236, 0.84)' : alpha(t.text, 0.76)
  const captionColor = isDark ? 'rgba(235, 244, 228, 0.62)' : alpha(t.text, 0.6)
  const hasLines = lines.length > 0 && lyrics?.source !== 'none'

  return (
    <Box
      sx={{
        height: '100%',
        width: '100%',
        maxWidth: 920,
        margin: 'auto',
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
        position: 'relative'
      }}
    >
      <Box sx={{ flexShrink: 0, textAlign: 'center', pt: 0.5, pb: 1.5 }}>
        <Typography
          variant="overline"
          sx={{
            display: 'block',
            lineHeight: 1.2,
            fontSize: 11.5,
            letterSpacing: '0.18em',
            color: overlineColor,
            textShadow: isDark ? '0 2px 14px rgba(0, 0, 0, 0.5)' : 'none'
          }}
        >
          Paroles
        </Typography>
        <Typography
          variant="caption"
          sx={{
            display: 'block',
            mt: 0.4,
            fontSize: 12.5,
            fontWeight: 500,
            letterSpacing: '0.02em',
            color: captionColor,
            textShadow: isDark ? '0 2px 12px rgba(0, 0, 0, 0.35)' : 'none'
          }}
        >
          {sourceLabel(lyrics) || track.title}
        </Typography>
      </Box>

      <Box sx={{ position: 'absolute', top: 0, right: 0, display: 'flex', gap: 0.5 }}>
        <Tooltip title="Rechercher à nouveau">
          <span>
            <IconButton
              size="small"
              aria-label="Rechercher à nouveau les paroles"
              disabled={loading}
              onClick={() => void load(true)}
              sx={{
                color: overlineColor,
                bgcolor: isDark ? 'rgba(0, 0, 0, 0.18)' : alpha(t.text, 0.06),
                '&:hover': { bgcolor: isDark ? 'rgba(0, 0, 0, 0.3)' : alpha(t.text, 0.12) },
                '&.Mui-disabled': { color: alpha(t.textVariant, 0.45) }
              }}
            >
              <RefreshRoundedIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title="Modifier les paroles">
          <span>
            <IconButton
              size="small"
              aria-label="Modifier les paroles"
              onClick={openEditor}
              sx={{
                color: overlineColor,
                bgcolor: isDark ? 'rgba(0, 0, 0, 0.18)' : alpha(t.text, 0.06),
                '&:hover': { bgcolor: isDark ? 'rgba(0, 0, 0, 0.3)' : alpha(t.text, 0.12) }
              }}
            >
              <EditRoundedIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      </Box>

      <Box
        ref={scrollRef}
        data-testid="lyrics-scroll"
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: loading && !lyrics ? 'hidden' : 'auto',
          px: { xs: 1.5, md: 4 },
          scrollBehavior: 'smooth'
        }}
      >
        {loading && !lyrics ? (
          <Box
            sx={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1.5
            }}
          >
            <CircularProgress size={30} />
            <Typography variant="body2" sx={{ color: captionColor }}>
              Recherche des paroles…
            </Typography>
          </Box>
        ) : hasLines ? (
          <Box
            component="div"
            sx={{
              minHeight: '100%',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 'clamp(14px, 2.2vh, 24px)',
              py: '22vh'
            }}
          >
            {lines.map((line, index) => {
              const active = synced && activeIndex === index
              const clickable = synced && line.time != null
              return (
                <Box
                  key={`${index}-${line.time ?? 'static'}`}
                  ref={
                    active
                      ? (node: HTMLDivElement | null) => {
                          activeLineRef.current = node
                        }
                      : undefined
                  }
                  component={clickable ? 'button' : 'div'}
                  type={clickable ? 'button' : undefined}
                  onClick={
                    clickable
                      ? () => {
                          if (line.time != null) seek(line.time)
                        }
                      : undefined
                  }
                  aria-current={active ? 'true' : undefined}
                  data-active={active ? 'true' : undefined}
                  sx={{
                    ...HERO_TITLE_SX,
                    m: 0,
                    p: 0,
                    border: 'none',
                    background: 'transparent',
                    fontFamily: 'inherit',
                    display: 'block',
                    width: '100%',
                    maxWidth: 860,
                    color: isDark ? '#F5FAF0' : '#10200E',
                    textShadow: isDark ? '0 3px 24px rgba(0, 0, 0, 0.45)' : 'none',
                    opacity: synced ? (active ? 1 : 0.4) : 0.92,
                    transform: active ? 'scale(1.02)' : 'none',
                    transition: 'opacity 240ms ease, transform 240ms ease, color 240ms ease',
                    cursor: clickable ? 'pointer' : 'default',
                    outline: 'none',
                    '&:focus-visible': { outline: `2px solid ${t.primary}`, outlineOffset: 6, borderRadius: '12px' },
                    ...(clickable
                      ? {
                          '&:hover': {
                            opacity: synced && active ? 1 : 0.72
                          }
                        }
                      : {})
                  }}
                >
                  {line.text}
                </Box>
              )
            })}
          </Box>
        ) : (
          <Box
            sx={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              gap: 1.25,
              px: 2,
              pb: 4
            }}
          >
            <Box
              sx={{
                width: 68,
                height: 68,
                borderRadius: '22px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: isDark ? '#D3F8C2' : t.onPrimaryContainer,
                bgcolor: isDark ? 'rgba(255, 255, 255, 0.08)' : alpha(t.primaryContainer, 0.85),
                mb: 0.5
              }}
            >
              <LyricsRoundedIcon sx={{ fontSize: 32 }} />
            </Box>
            <Typography
              variant="h6"
              sx={{
                fontWeight: 700,
                fontSize: 20,
                color: isDark ? '#F5FAF0' : '#10200E',
                textShadow: isDark ? '0 2px 16px rgba(0, 0, 0, 0.4)' : 'none'
              }}
            >
              {loading ? 'Recherche des paroles…' : 'Aucunes paroles pour ce morceau'}
            </Typography>
            <Typography
              variant="body2"
              sx={{
                maxWidth: 430,
                lineHeight: 1.6,
                color: isDark ? 'rgba(235, 244, 228, 0.72)' : alpha(t.text, 0.72)
              }}
            >
              {loading
                ? 'Recherche dans les paroles intégrées au fichier puis auprès de LRCLIB.'
                : (lyrics?.message ?? 'Aucunes paroles trouvées. Vous pouvez les ajouter manuellement.')}
            </Typography>
            {!loading && (
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: 'center', mt: 1.25 }}>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<RefreshRoundedIcon />}
                  onClick={() => void load(true)}
                  sx={{
                    borderColor: isDark ? 'rgba(235, 244, 228, 0.34)' : alpha(t.text, 0.26),
                    color: isDark ? '#F5FAF0' : t.text,
                    '&:hover': {
                      borderColor: isDark ? 'rgba(235, 244, 228, 0.6)' : alpha(t.text, 0.46),
                      bgcolor: isDark ? 'rgba(255, 255, 255, 0.08)' : alpha(t.text, 0.06)
                    }
                  }}
                >
                  Réessayer
                </Button>
                <Button variant="contained" size="small" startIcon={<EditRoundedIcon />} onClick={openEditor}>
                  Ajouter des paroles
                </Button>
              </Box>
            )}
          </Box>
        )}
      </Box>

      <Dialog
        open={editorOpen}
        onClose={() => {
          if (!saving) setEditorOpen(false)
        }}
        maxWidth="sm"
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
            {track.title}
          </Typography>
          <Typography variant="h6" sx={{ fontWeight: 800, fontSize: 22, lineHeight: 1.25 }}>
            Paroles du morceau
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ px: 3, pb: 1 }}>
          <Typography variant="body2" sx={{ color: t.textVariant, lineHeight: 1.55, mb: 1.5 }}>
            Collez les paroles ci-dessous. Pour des paroles synchronisées, utilisez le format LRC
            (une ligne par phrase, précédée de son horodatage).
          </Typography>
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={10}
            maxRows={16}
            label="Paroles"
            placeholder={'[00:12.34] Première ligne\n[00:18.00] Deuxième ligne'}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            helperText="Exemple LRC : [00:12.34] texte de la ligne"
            slotProps={{
              htmlInput: { 'aria-label': 'Texte des paroles', spellCheck: false },
              formHelperText: { sx: { color: t.textVariant, mx: 0.5 } }
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                alignItems: 'flex-start',
                borderRadius: '16px',
                bgcolor: alpha(t.text, 0.04),
                fontSize: 14,
                '& textarea': { lineHeight: 1.55, fontFamily: 'inherit' },
                '& fieldset': { borderColor: t.outline },
                '&:hover fieldset': { borderColor: alpha(t.primary, 0.45) },
                '&.Mui-focused fieldset': { borderColor: t.primary }
              },
              '& .MuiInputLabel-root': { color: t.textVariant },
              '& .MuiInputLabel-root.Mui-focused': { color: t.primary }
            }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, pt: 1.5, gap: 1, flexWrap: 'wrap' }}>
          {lyrics?.source === 'manual' && (
            <Button
              color="error"
              disabled={saving}
              onClick={() => void handleClearManual()}
              sx={{ mr: 'auto' }}
            >
              Supprimer
            </Button>
          )}
          <Button
            onClick={() => setEditorOpen(false)}
            disabled={saving}
            sx={{ color: t.textVariant }}
          >
            Annuler
          </Button>
          <Button
            variant="contained"
            disabled={saving || !draft.trim()}
            onClick={() => void handleSave()}
          >
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
