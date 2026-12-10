import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
import { certifications } from './certifications'
import { migrateLegacy } from './services/storage'
import './styles/tokens.css'
import './styles/global.css'

// Tag results of the previous (inactive) banks as legacy. Originals are neither changed nor deleted.
migrateLegacy(certifications.map((c) => c.id))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)

