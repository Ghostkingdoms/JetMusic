import { resolve } from 'node:path'
import { defineConfig } from 'electron-vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// La CSP n'est injectée qu'au build : en développement, Vite / React Refresh
// ont besoin de scripts inline pour le HMR.
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: jetmusic:",
  "media-src 'self' blob: jetmusic:",
  "font-src 'self' data:"
].join('; ')

const cspPlugin = (): Plugin => ({
  name: 'jetmusic:csp',
  apply: 'build',
  transformIndexHtml() {
    return [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
        injectTo: 'head-prepend'
      }
    ]
  }
})

export default defineConfig({
  main: {
    build: {
      // music-metadata est publié en ESM uniquement : on le bundle dans le
      // processus principal plutôt que de le laisser externe.
      externalizeDeps: {
        exclude: ['music-metadata']
      }
    }
  },
  preload: {},
  renderer: {
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src')
      }
    },
    plugins: [react(), cspPlugin()]
  }
})
