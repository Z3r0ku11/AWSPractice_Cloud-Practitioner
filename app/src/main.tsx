// Global styles first, so that component styles win.
import './styles/fonts.css'
import './styles/tokens.css'
import './styles/global.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
import { completeSignIn } from './courses/auth'
import { certifications } from './certifications'
import { migrateLegacy } from './services/storage'

// Tag results of the previous (inactive) banks as legacy. Originals are neither changed nor deleted.
migrateLegacy(certifications.map((c) => c.id))

// Reads the sign-in response, if any, before the hash router looks at the address.
await completeSignIn()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)

