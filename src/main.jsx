import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import './styles/global.css'
import { unlockAudio } from './utils/sound'

window.addEventListener('pointerdown', unlockAudio, { once: true }) // sound needs one tap first

registerSW({ immediate: true }) // enables offline caching

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
