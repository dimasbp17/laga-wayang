import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import '@fontsource/baloo-2/latin-600.css'
import '@fontsource/baloo-2/latin-800.css'
import '@fontsource/berkshire-swash/latin-400.css'
import './index.css'
import App from './App'
import { bootGame } from './game/game'
import { installGestureGuards } from './ui/device'

installGestureGuards()
registerSW({ immediate: true })

const root = createRoot(document.getElementById('root')!)
bootGame(document.getElementById('game')!).then(
  () => root.render(<StrictMode><App /></StrictMode>),
  (error) => {
    console.error('Permainan gagal dimulai:', error)
    root.render(<p className="p-6 text-center text-lg text-white">Permainan gagal dimulai. Coba muat ulang halaman ini.</p>)
  },
)
