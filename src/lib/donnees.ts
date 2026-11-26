import { useEffect, useSyncExternalStore } from 'react'
import { RESTAURANT_SLUG, supabase } from './supabase'
import type { Plat, Restaurant } from './types'

export type Donnees = { restaurant: Restaurant; plats: Plat[] }

const CACHE = 'sn-donnees-v2'
const CHAMPS_PLAT = 'id, restaurant_id, nom, description, prix, photo_url, categorie, du_jour, plat_du_chef, actif, ordre, epuise, avec_accompagnement, incontournable, badge, origine, histoire'
const CHAMPS = `id, slug, nom, slogan, description, logo_url, whatsapp, telephone, adresse, ville, maps_url, acompte_pourcent, config, resto_plats(${CHAMPS_PLAT})`

type Etat = { donnees: Donnees | null; erreur: string | null }

function lireCache(): Donnees | null {
  try { return JSON.parse(localStorage.getItem(CACHE) || 'null') } catch { return null }
}

let etat: Etat = { donnees: lireCache(), erreur: null }
let dernier = 0
let enCours: Promise<void> | null = null
const abonnes = new Set<() => void>()
const emettre = (n: Etat) => { etat = n; abonnes.forEach(f => f()) }

/** Charge le restaurant et sa carte (une seule requête). Les données en cache s'affichent tout de suite. */
export function chargerDonnees(): Promise<void> {
  if (enCours) return enCours
  enCours = (async () => {
    const { data, error } = await supabase
      .from('resto_restaurants').select(CHAMPS)
      .eq('slug', RESTAURANT_SLUG)
      .order('ordre', { referencedTable: 'resto_plats' })
      .single()
    dernier = Date.now()
    if (error || !data) {
      if (!etat.donnees) emettre({ donnees: null, erreur: 'Le menu ne se charge pas. Vérifiez votre connexion puis réessayez.' })
      return
    }
    const { resto_plats, ...restaurant } = data as unknown as Restaurant & { resto_plats: Plat[] }
    const donnees: Donnees = { restaurant: { ...restaurant, config: restaurant.config ?? {} }, plats: resto_plats ?? [] }
    try { localStorage.setItem(CACHE, JSON.stringify(donnees)) } catch { /* stockage indisponible */ }
    emettre({ donnees, erreur: null })
  })().finally(() => { enCours = null })
  return enCours
}

function abonner(cb: () => void) {
  abonnes.add(cb)
  return () => { abonnes.delete(cb) }
}

export function useDonnees() {
  const e = useSyncExternalStore(abonner, () => etat)
  useEffect(() => {
    if (Date.now() - dernier > 15_000) chargerDonnees()
    // Retour sur l'onglet : on recharge le menu (la gérante a pu le modifier entre-temps)
    const f = () => { if (document.visibilityState === 'visible' && Date.now() - dernier > 30_000) chargerDonnees() }
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [])
  return e
}
