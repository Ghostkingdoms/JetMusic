import { useState } from 'react'
import { Box, Slider, Typography, useTheme } from '@mui/material'
import { usePlayer } from '../state/PlayerContext'
import { formatTime } from '../lib/format'
import { getTonal } from '../theme'

interface SeekSliderProps {
  /** Affiche les temps courant / total sous la barre. */
  showTimes?: boolean
  /** Version compacte pour la barre du bas. */
  dense?: boolean
}

export function SeekSlider({ showTimes = true, dense = false }: SeekSliderProps): React.JSX.Element {
  const { currentTime, duration, seek, currentTrack } = usePlayer()
  const theme = useTheme()
  const t = getTonal(theme)
  const [dragValue, setDragValue] = useState<number | null>(null)

  const max = duration > 0 && Number.isFinite(duration) ? duration : 0
  const disabled = !currentTrack || max <= 0
  const displayed = disabled ? 0 : (dragValue ?? Math.min(currentTime, max))

  return (
    <Box sx={{ width: '100%' }}>
      <Slider
        value={displayed}
        min={0}
        max={max > 0 ? max : 1}
        step={0.1}
        disabled={disabled}
        aria-label="Progression de la lecture"
        onChange={(_, value) => setDragValue(typeof value === 'number' ? value : value[0])}
        onChangeCommitted={(_, value) => {
          setDragValue(null)
          seek(typeof value === 'number' ? value : value[0])
        }}
        sx={
          dense
            ? {
                py: 0.5,
                '& .MuiSlider-thumb': { width: 12, height: 12 }
              }
            : undefined
        }
      />
      {showTimes && (
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: -0.25 }}>
          <Typography
            variant="body2"
            sx={{
              fontWeight: 600,
              fontSize: 13,
              fontVariantNumeric: 'tabular-nums',
              color: t.text
            }}
          >
            {formatTime(displayed)}
          </Typography>
          <Typography
            variant="body2"
            sx={{
              fontWeight: 600,
              fontSize: 13,
              fontVariantNumeric: 'tabular-nums',
              color: t.text
            }}
          >
            {formatTime(max)}
          </Typography>
        </Box>
      )}
    </Box>
  )
}
