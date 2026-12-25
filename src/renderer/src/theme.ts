import { alpha, createTheme, type Theme } from '@mui/material/styles'
import type { ThemeMode } from '../../shared/types'

export interface TonalTokens {
  /** Fond général de la fenêtre (aussi utilisé pour la barre de titre native). */
  bg: string
  surface: string
  surfaceHigh: string
  surfaceHighest: string
  outline: string
  text: string
  textVariant: string
  primary: string
  onPrimary: string
  primaryContainer: string
  onPrimaryContainer: string
  secondaryContainer: string
  onSecondaryContainer: string
  trackInactive: string
  heroGradient: string
}

export const tonal: Record<ThemeMode, TonalTokens> = {
  dark: {
    bg: '#0E150E',
    surface: '#151F17',
    surfaceHigh: '#1E2C21',
    surfaceHighest: '#28392B',
    outline: 'rgba(196, 222, 190, 0.14)',
    text: '#E3EBDD',
    textVariant: '#AEBFA9',
    primary: '#A9E58F',
    onPrimary: '#0B3B00',
    primaryContainer: '#2F5D25',
    onPrimaryContainer: '#C9F8B4',
    secondaryContainer: '#CFE8BC',
    onSecondaryContainer: '#1C3315',
    trackInactive: 'rgba(227, 235, 221, 0.26)',
    heroGradient:
      'radial-gradient(900px 520px at 50% -8%, rgba(120, 200, 120, 0.28) 0%, rgba(120, 200, 120, 0) 62%), ' +
      'radial-gradient(700px 480px at 100% 108%, rgba(80, 150, 90, 0.22) 0%, rgba(80, 150, 90, 0) 60%), ' +
      'linear-gradient(180deg, #16231A 0%, #101810 100%)'
  },
  light: {
    bg: '#F7FBF2',
    surface: '#FFFFFF',
    surfaceHigh: '#E7F1DF',
    surfaceHighest: '#D9E8CF',
    outline: 'rgba(26, 48, 22, 0.14)',
    text: '#16210F',
    textVariant: '#52624C',
    primary: '#3C7A2B',
    onPrimary: '#FFFFFF',
    primaryContainer: '#BCEFA6',
    onPrimaryContainer: '#0B2003',
    secondaryContainer: '#D3E9C1',
    onSecondaryContainer: '#1B3314',
    trackInactive: 'rgba(22, 33, 15, 0.20)',
    heroGradient:
      'radial-gradient(900px 520px at 50% -8%, rgba(120, 190, 100, 0.35) 0%, rgba(120, 190, 100, 0) 62%), ' +
      'radial-gradient(700px 480px at 100% 108%, rgba(150, 200, 120, 0.28) 0%, rgba(150, 200, 120, 0) 60%), ' +
      'linear-gradient(180deg, #EFF7E7 0%, #E6F1DB 100%)'
  }
}

export const TOOLTIP_BG = { dark: '#2B3B2E', light: '#1C3315' }

export function getTonal(theme: Theme): TonalTokens {
  return tonal[theme.palette.mode === 'light' ? 'light' : 'dark']
}

export function buildTheme(mode: ThemeMode): Theme {
  const t = tonal[mode]

  return createTheme({
    palette: {
      mode,
      primary: { main: t.primary, contrastText: t.onPrimary },
      secondary: { main: t.secondaryContainer, contrastText: t.onSecondaryContainer },
      background: { default: t.bg, paper: t.surface },
      text: { primary: t.text, secondary: t.textVariant },
      divider: t.outline
    },
    shape: { borderRadius: 16 },
    typography: {
      fontFamily: '"Roboto", "Segoe UI", system-ui, sans-serif',
      h4: { fontWeight: 800, letterSpacing: '-0.02em' },
      h5: { fontWeight: 700, letterSpacing: '-0.015em' },
      h6: { fontWeight: 600 },
      button: { textTransform: 'none', fontWeight: 600 },
      subtitle1: { fontWeight: 500 },
      overline: { fontWeight: 600, letterSpacing: '0.14em' }
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: (theme) => ({
          'html, body, #root': { height: '100%' },
          body: {
            margin: 0,
            overflow: 'hidden',
            backgroundColor: theme.palette.background.default,
            color: theme.palette.text.primary,
            WebkitFontSmoothing: 'antialiased',
            userSelect: 'none'
          },
          'input, textarea': { userSelect: 'text' },
          '::-webkit-scrollbar': { width: 10, height: 10 },
          '::-webkit-scrollbar-track': { background: 'transparent' },
          '::-webkit-scrollbar-thumb': {
            background: alpha(theme.palette.text.primary, 0.18),
            borderRadius: 999,
            border: '3px solid transparent',
            backgroundClip: 'content-box'
          },
          '::-webkit-scrollbar-thumb:hover': {
            background: alpha(theme.palette.text.primary, 0.3),
            border: '3px solid transparent',
            backgroundClip: 'content-box'
          }
        })
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            borderRadius: 999,
            paddingLeft: 20,
            paddingRight: 20,
            minHeight: 40,
            fontWeight: 600
          },
          sizeSmall: { minHeight: 34, paddingLeft: 14, paddingRight: 14 },
          sizeLarge: { minHeight: 48, paddingLeft: 26, paddingRight: 26, fontSize: '1rem' }
        }
      },
      MuiIconButton: {
        styleOverrides: {
          root: { borderRadius: 999 }
        }
      },
      MuiSlider: {
        styleOverrides: {
          root: ({ theme }) => ({
            height: 6,
            padding: '12px 0',
            '& .MuiSlider-rail': {
              opacity: 1,
              backgroundColor: tonal[theme.palette.mode === 'light' ? 'light' : 'dark'].trackInactive,
              borderRadius: 999
            },
            '& .MuiSlider-track': {
              border: 'none',
              borderRadius: 999
            },
            '& .MuiSlider-thumb': {
              width: 16,
              height: 16,
              boxShadow: 'none',
              '&:hover, &.Mui-focusVisible, &.Mui-active': {
                boxShadow: `0 0 0 8px ${alpha(theme.palette.primary.main, 0.2)}`
              }
            },
            '&.Mui-disabled .MuiSlider-thumb': { display: 'none' }
          })
        }
      },
      MuiTooltip: {
        defaultProps: { arrow: true, enterDelay: 450, enterNextDelay: 300 },
        styleOverrides: {
          tooltip: ({ theme }) => ({
            backgroundColor: TOOLTIP_BG[theme.palette.mode === 'light' ? 'light' : 'dark'],
            color: '#E9F0E3',
            fontSize: 12,
            fontWeight: 500,
            borderRadius: 10,
            padding: '6px 10px'
          }),
          arrow: ({ theme }) => ({
            color: TOOLTIP_BG[theme.palette.mode === 'light' ? 'light' : 'dark']
          })
        }
      },
      MuiAlert: {
        styleOverrides: {
          root: { borderRadius: 16, fontWeight: 500 }
        }
      }
    }
  })
}
