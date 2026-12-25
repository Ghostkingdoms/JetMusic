import { useEffect, useState } from 'react'
import { Box, useTheme } from '@mui/material'
import MusicNoteRoundedIcon from '@mui/icons-material/MusicNoteRounded'
import { coverUrl } from '../lib/format'
import { getTonal } from '../theme'

interface CoverArtProps {
  coverFile: string | null
  /** Taille CSS (nombre en px ou valeur arbitraire, ex. "clamp(180px, 31vh, 290px)"). */
  size: number | string
  radius?: number
  iconSize?: number | string
  shadow?: boolean
}

export function CoverArt({
  coverFile,
  size,
  radius = 20,
  iconSize,
  shadow = false
}: CoverArtProps): React.JSX.Element {
  const theme = useTheme()
  const t = getTonal(theme)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [coverFile])

  const boxShadow = shadow ? '0 28px 56px -26px rgba(0, 0, 0, 0.7)' : 'none'
  const fallbackIcon =
    iconSize ?? (typeof size === 'number' ? Math.round(size * 0.42) : 'clamp(64px, 12vh, 120px)')

  if (coverFile && !failed) {
    return (
      <Box
        component="img"
        src={coverUrl(coverFile)}
        alt=""
        draggable={false}
        onError={() => setFailed(true)}
        sx={{
          width: size,
          height: size,
          flexShrink: 0,
          display: 'block',
          objectFit: 'cover',
          borderRadius: `${radius}px`,
          bgcolor: t.surfaceHigh,
          boxShadow
        }}
      />
    )
  }

  return (
    <Box
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: `${radius}px`,
        background: `linear-gradient(135deg, ${t.primaryContainer} 0%, ${t.surfaceHigh} 100%)`,
        color: t.onPrimaryContainer,
        boxShadow
      }}
    >
      <MusicNoteRoundedIcon sx={{ fontSize: fallbackIcon }} />
    </Box>
  )
}
