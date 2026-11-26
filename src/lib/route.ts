import { useSyncExternalStore } from 'react'

const EVT = 'sn:navigation'

function abonner(cb: () => void) {
  window.addEventListener('popstate', cb)
  window.addEventListener(EVT, cb)
  return () => {
    window.removeEventListener('popstate', cb)
    window.removeEventListener(EVT, cb)
  }
}

export function useChemin() {
  return useSyncExternalStore(abonner, () => window.location.pathname)
}

/** Navigation interne sans rechargement. `ancre` = id de section à atteindre sur la page d'accueil. */
export function naviguer(chemin: string, opts: { remplacer?: boolean; ancre?: string } = {}) {
  const url = chemin + (opts.ancre ? `#${opts.ancre}` : '')
  if (opts.remplacer) history.replaceState(null, '', url)
  else history.pushState(null, '', url)
  window.dispatchEvent(new Event(EVT))
  if (opts.ancre) {
    requestAnimationFrame(() => setTimeout(() => document.getElementById(opts.ancre!)?.scrollIntoView({ behavior: 'smooth' }), 60))
  } else {
    window.scrollTo({ top: 0 })
  }
}

/** Props pour un lien interne : <a {...lien('/commande')}> */
export function lien(chemin: string, ancre?: string) {
  return {
    href: chemin + (ancre ? `#${ancre}` : ''),
    onClick: (e: React.MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
      e.preventDefault()
      naviguer(chemin, { ancre })
    },
  }
}
