export type Zone = { nom: string; frais: number | null; note?: string }

/** Réglages propres au restaurant (colonne resto_restaurants.config). Les prix sont en centimes. */
export type Config = {
  devise?: 'EUR'
  fuseau?: string
  /** 0 = dimanche … 6 = samedi */
  jour_service?: number
  jour_limite?: number
  heure_limite?: string
  retrait_des?: string
  creneaux_retrait?: string[]
  creneaux_livraison?: string[]
  commandes_ouvertes?: boolean
  annonce?: string
  adresse_retrait?: string
  prefixe?: string
  zones?: Zone[]
  facebook?: string
  instagram?: string
  demo?: { actif: boolean; concepteur?: string }
}

export type Restaurant = {
  id: string
  slug: string
  nom: string
  slogan: string | null
  description: string | null
  logo_url: string | null
  whatsapp: string
  telephone: string | null
  adresse: string | null
  ville: string | null
  maps_url: string | null
  acompte_pourcent: number
  config: Config
}

export type Categorie = 'Plats' | 'Grillades' | 'Accompagnements' | 'Boissons' | 'Desserts'
export const CATEGORIES: Categorie[] = ['Plats', 'Grillades', 'Accompagnements', 'Boissons', 'Desserts']

export type Plat = {
  id: string
  restaurant_id: string
  nom: string
  description: string | null
  prix: number
  photo_url: string | null
  categorie: Categorie | string
  /** au menu de la semaine */
  du_jour: boolean
  /** spécial de la semaine */
  plat_du_chef: boolean
  actif: boolean
  ordre: number
  epuise: boolean
  avec_accompagnement: boolean
  incontournable: boolean
  badge: string | null
  origine: string | null
  histoire: string | null
}

export type LigneCommande = {
  plat_id: string
  nom: string
  prix: number
  quantite: number
  accompagnement: string | null
  categorie?: string
}

export type Statut = 'nouvelle' | 'validee' | 'prete' | 'remise' | 'annulee'

export type Commande = {
  id: string
  restaurant_id: string
  reference: string
  date_service: string
  nom: string
  telephone: string
  mode: 'retrait' | 'livraison'
  zone: string | null
  adresse: string | null
  creneau: string | null
  lignes: LigneCommande[]
  sous_total: number
  frais_livraison: number | null
  total: number
  acompte: number
  note: string | null
  statut: Statut
  demo: boolean
  created_at: string
  updated_at: string
}

/** Réponse de la fonction resto_passer_commande */
export type CommandeEnregistree = {
  reference: string
  date_service: string
  limite: string
  lignes: LigneCommande[]
  sous_total: number
  frais_livraison: number | null
  total: number
  acompte: number
}

export const estAccompagnement = (p: Plat) => p.categorie === 'Accompagnements'
export const estBoisson = (p: Plat) => p.categorie === 'Boissons'
