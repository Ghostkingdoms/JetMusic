import '@fontsource/roboto/300.css'
import '@fontsource/roboto/400.css'
import '@fontsource/roboto/500.css'
import '@fontsource/roboto/700.css'
import '@fontsource/roboto/800.css'
import { createRoot } from 'react-dom/client'
import App from './App'
import { PinApp } from './components/PinApp'
import { PlayerProvider } from './state/PlayerContext'
import './styles.css'

const container = document.getElementById('root')
if (!container) throw new Error('Élément #root introuvable')

const isPinWindow = new URLSearchParams(window.location.search).get('mode') === 'pin'
if (isPinWindow) {
  document.documentElement.classList.add('pin-window')
  document.body.classList.add('pin-window')
}

createRoot(container).render(
  isPinWindow ? (
    <PinApp />
  ) : (
    <PlayerProvider>
      <App />
    </PlayerProvider>
  )
)
