import { useId } from 'react'
import { Box, useTheme } from '@mui/material'

interface JetLogoProps {
  /** Côté du carré en pixels (ou valeur CSS). */
  size?: number | string
}

interface LogoPalette {
  bgA: string
  bgB: string
  bgC: string
  glowColor: string
  glowOpacity: string
  markA: string
  markB: string
  rim: string
  rimSoft: string
  bottomColor: string
  bottomOpacity: string
}

const PALETTES: Record<'dark' | 'light', LogoPalette> = {
  dark: {
    bgA: '#213C26',
    bgB: '#0E1C10',
    bgC: '#070F08',
    glowColor: '#A9E58F',
    glowOpacity: '0.24',
    markA: '#D3F8C2',
    markB: '#9EDF83',
    rim: 'rgba(255,255,255,0.11)',
    rimSoft: 'rgba(255,255,255,0.03)',
    bottomColor: '#000000',
    bottomOpacity: '0.34'
  },
  light: {
    bgA: '#F4FBEF',
    bgB: '#E4F4D9',
    bgC: '#CFE9C0',
    glowColor: '#FFFFFF',
    glowOpacity: '0.62',
    markA: '#31802A',
    markB: '#123B0F',
    rim: 'rgba(255,255,255,0.9)',
    rimSoft: 'rgba(18,59,15,0.10)',
    bottomColor: '#27591F',
    bottomOpacity: '0.10'
  }
}

/**
 * Logo « Note-jet » de JetMusic : note de musique dont la hampe se prolonge
 * en trois traînées, dans un squircle Material You. Les couleurs suivent
 * automatiquement le thème clair / sombre de l'application.
 */
export function JetLogo({ size = 36 }: JetLogoProps): React.JSX.Element {
  const rawId = useId()
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '')
  const theme = useTheme()
  const mode = theme.palette.mode === 'light' ? 'light' : 'dark'
  const pal = PALETTES[mode]

  const bgId = `jm-bg-${uid}`
  const glowId = `jm-glow-${uid}`
  const bottomId = `jm-bot-${uid}`
  const markId = `jm-mk-${uid}`

  return (
    <Box
      component="svg"
      viewBox="0 0 512 512"
      aria-hidden="true"
      focusable="false"
      sx={{ width: size, height: size, flexShrink: 0, display: 'block' }}
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={pal.bgA} />
          <stop offset="0.52" stopColor={pal.bgB} />
          <stop offset="1" stopColor={pal.bgC} />
        </linearGradient>
        <radialGradient id={glowId} cx="26%" cy="16%" r="86%">
          <stop offset="0" stopColor={pal.glowColor} stopOpacity={pal.glowOpacity} />
          <stop offset="0.55" stopColor={pal.glowColor} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={bottomId} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={pal.bottomColor} stopOpacity={pal.bottomOpacity} />
          <stop offset="0.45" stopColor={pal.bottomColor} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={markId} gradientUnits="userSpaceOnUse" x1="126" y1="104" x2="396" y2="408">
          <stop offset="0" stopColor={pal.markA} />
          <stop offset="1" stopColor={pal.markB} />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="128" fill={`url(#${bgId})`} />
      <rect width="512" height="512" rx="128" fill={`url(#${glowId})`} />
      <rect width="512" height="512" rx="128" fill={`url(#${bottomId})`} />
      <rect x="2" y="2" width="508" height="508" rx="126" fill="none" stroke={pal.rim} strokeWidth="4" />
      <rect x="6" y="6" width="500" height="500" rx="122" fill="none" stroke={pal.rimSoft} strokeWidth="2" />
      <g fill="none" stroke={`url(#${markId})`} strokeLinecap="round">
        <path d="M245 322 V142" strokeWidth="34" />
        <path d="M252 158 C306 166 352 188 382 224" strokeWidth="30" />
        <path d="M247 208 C290 212 325 228 348 254" strokeWidth="25" strokeOpacity="0.84" />
        <path d="M244 254 C274 257 297 268 314 286" strokeWidth="21" strokeOpacity="0.62" />
      </g>
      <ellipse cx="196" cy="321" rx="65" ry="47" transform="rotate(-22 196 321)" fill={`url(#${markId})`} />
    </Box>
  )
}
