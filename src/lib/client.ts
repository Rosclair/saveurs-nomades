import type { CommandeEnregistree } from './types'

/** Coordonnées mémorisées sur l'appareil du client pour qu'il n'ait pas à tout retaper la semaine suivante */
export type InfosClient = { nom: string; telephone: string; mode: 'retrait' | 'livraison'; zone: string; adresse: string }

const CLIENT = 'sn-client-v1'
const DERNIERE = 'sn-derniere-commande'
const HISTO = 'sn-historique-v1'

export function lireClient(): Partial<InfosClient> {
  try { return JSON.parse(localStorage.getItem(CLIENT) || '{}') } catch { return {} }
}
export function ecrireClient(i: InfosClient) {
  try { localStorage.setItem(CLIENT, JSON.stringify(i)) } catch { /* ignoré */ }
}

export type DerniereCommande = CommandeEnregistree & {
  nom: string
  mode: 'retrait' | 'livraison'
  zone: string | null
  adresse: string | null
  creneau: string | null
  url: string
}

export function ecrireDerniere(c: DerniereCommande) {
  try {
    sessionStorage.setItem(DERNIERE, JSON.stringify(c))
    localStorage.setItem(HISTO, JSON.stringify({ reference: c.reference, date_service: c.date_service, lignes: c.lignes }))
  } catch { /* ignoré */ }
}
export function lireDerniere(): DerniereCommande | null {
  try { return JSON.parse(sessionStorage.getItem(DERNIERE) || 'null') } catch { return null }
}
/** Dernière commande passée sur cet appareil (pour proposer « recommander la même chose ») */
export function lireHistorique(): Pick<CommandeEnregistree, 'reference' | 'date_service' | 'lignes'> | null {
  try { return JSON.parse(localStorage.getItem(HISTO) || 'null') } catch { return null }
}

/** Identifiant anonyme de l'appareil, pour ne compter qu'une fois chaque « Je le réclame » */
export function empreinte() {
  try {
    let e = localStorage.getItem('sn-empreinte')
    if (!e) {
      e = crypto.randomUUID()
      localStorage.setItem('sn-empreinte', e)
    }
    return e
  } catch { return crypto.randomUUID() }
}
export function lireReclames(): string[] {
  try { return JSON.parse(localStorage.getItem('sn-reclames') || '[]') } catch { return [] }
}
export function ajouterReclame(id: string) {
  try { localStorage.setItem('sn-reclames', JSON.stringify([...new Set([...lireReclames(), id])])) } catch { /* ignoré */ }
}
