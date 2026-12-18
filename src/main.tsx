import { createRoot } from 'react-dom/client'
import '@fontsource-variable/manrope/index.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import '@fontsource/caveat/latin-500.css'
import './style.css'
import './studio.css'
import { App } from './App'
createRoot(document.getElementById('root')!).render(<App />)
