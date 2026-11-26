import { useSyncExternalStore } from 'react'

/** Un article = un plat + son accompagnement. Deux Eru avec des accompagnements différents = deux articles. */
export type Article = { cle: string; platId: string; accompagnement: string | null; quantite: number }

const CLE = 'sn-panier-v1'
const MAX = 30

function lire(): Article[] {
  try {
    const v = JSON.parse(localStorage.getItem(CLE) || '[]')
    return Array.isArray(v) ? v.filter(a => a && typeof a.platId === 'string' && a.quantite > 0) : []
  } catch { return [] }
}

let etat: Article[] = lire()
const abonnes = new Set<() => void>()

function emettre(n: Article[]) {
  etat = n
  try { localStorage.setItem(CLE, JSON.stringify(etat)) } catch { /* navigation privée */ }
  abonnes.forEach(f => f())
}

export const cleArticle = (platId: string, accompagnement: string | null) => `${platId}|${accompagnement ?? ''}`

export const panier = {
  ajouter(platId: string, accompagnement: string | null, quantite = 1) {
    const cle = cleArticle(platId, accompagnement)
    const existe = etat.find(a => a.cle === cle)
    emettre(existe
      ? etat.map(a => a.cle === cle ? { ...a, quantite: Math.min(MAX, a.quantite + quantite) } : a)
      : [...etat, { cle, platId, accompagnement, quantite: Math.min(MAX, quantite) }])
  },
  changer(cle: string, delta: number) {
    emettre(etat.flatMap(a => {
      if (a.cle !== cle) return [a]
      const q = Math.min(MAX, a.quantite + delta)
      return q > 0 ? [{ ...a, quantite: q }] : []
    }))
  },
  changerAccompagnement(cle: string, accompagnement: string) {
    const a = etat.find(x => x.cle === cle)
    if (!a) return
    const nouvelle = cleArticle(a.platId, accompagnement)
    const cible = etat.find(x => x.cle === nouvelle)
    emettre(cible
      ? etat.filter(x => x.cle !== cle).map(x => x.cle === nouvelle ? { ...x, quantite: Math.min(MAX, x.quantite + a.quantite) } : x)
      : etat.map(x => x.cle === cle ? { ...x, cle: nouvelle, accompagnement } : x))
  },
  retirer(cle: string) { emettre(etat.filter(a => a.cle !== cle)) },
  remplacer(articles: Article[]) { emettre(articles) },
  vider() { emettre([]) },
}

function abonner(cb: () => void) {
  abonnes.add(cb)
  return () => { abonnes.delete(cb) }
}

export function usePanier() {
  return useSyncExternalStore(abonner, () => etat)
}

/** Quantité totale d'un plat dans le panier (tous accompagnements confondus) */
export const quantitePlat = (articles: Article[], platId: string) =>
  articles.filter(a => a.platId === platId).reduce((s, a) => s + a.quantite, 0)
