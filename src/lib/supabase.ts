import { createClient } from '@supabase/supabase-js'

// Projet Supabase partagé par tous les restaurants (tables resto_*). La clé publique est faite pour le navigateur :
// la sécurité repose sur les règles RLS et les fonctions resto_passer_commande / resto_reclamer_plat.
const url = import.meta.env.VITE_SUPABASE_URL || 'https://lrvbdvhyprpgfwhwsvky.supabase.co'
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_OR8rp_8njwRv5OsKugfAnQ__Nhm3cdL'
export const RESTAURANT_SLUG = import.meta.env.VITE_RESTAURANT_SLUG || 'saveurs-nomades'

export const supabase = createClient(url, key)
