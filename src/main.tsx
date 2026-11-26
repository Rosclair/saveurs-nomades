import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/merriweather/wght.css'
import '@fontsource-variable/merriweather/wght-italic.css'
import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-500.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow/latin-700.css'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800.css'
import '@fontsource/barlow-condensed/latin-800-italic.css'
import './index.css'
import { useChemin } from './lib/route'
import { enregistrerServiceWorker } from './lib/installation'
import Accueil from './site/Accueil'
import Commande from './site/Commande'
import Merci from './site/Merci'

const Admin = lazy(() => import('./admin/Admin'))

function App() {
  const chemin = useChemin()
  if (chemin.startsWith('/admin')) {
    return <Suspense fallback={<div className="min-h-screen bg-creme" />}><Admin /></Suspense>
  }
  if (chemin.startsWith('/commande')) return <Commande />
  if (chemin.startsWith('/merci')) return <Merci />
  return <Accueil />
}

enregistrerServiceWorker()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
