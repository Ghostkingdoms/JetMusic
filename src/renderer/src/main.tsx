import '@fontsource/roboto/300.css'
import '@fontsource/roboto/400.css'
import '@fontsource/roboto/500.css'
import '@fontsource/roboto/700.css'
import '@fontsource/roboto/800.css'
import { createRoot } from 'react-dom/client'
import App from './App'
import { PlayerProvider } from './state/PlayerContext'
import './styles.css'

const container = document.getElementById('root')
if (!container) throw new Error('Élément #root introuvable')

createRoot(container).render(
  <PlayerProvider>
    <App />
  </PlayerProvider>
)
