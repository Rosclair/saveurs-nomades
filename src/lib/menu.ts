import type { Article } from './panier'
import type { Plat } from './types'

/** Range la carte : ce qui est au menu ce samedi, et le reste du catalogue */
export function menuSemaine(plats: Plat[]) {
  const actifs = plats.filter(p => p.actif)
  const auMenu = actifs.filter(p => p.du_jour)
  const accompagnements = auMenu.filter(p => p.categorie === 'Accompagnements' && !p.epuise)
  const boissons = auMenu.filter(p => p.categorie === 'Boissons' || p.categorie === 'Desserts')
  const mets = auMenu.filter(p => p.categorie !== 'Accompagnements' && p.categorie !== 'Boissons' && p.categorie !== 'Desserts')
  const special = mets.find(p => p.plat_du_chef) ?? null
  // Les incontournables d'abord, puis l'ordre choisi par la gérante
  const autres = mets.filter(p => p !== special).sort((a, b) => Number(b.incontournable) - Number(a.incontournable) || a.ordre - b.ordre)
  const catalogue = actifs.filter(p => !p.du_jour && p.categorie !== 'Accompagnements')
  return { special, autres, mets, accompagnements, boissons, catalogue }
}

export type LignePanier = Article & { plat: Plat; total: number }

/** Articles du panier encore commandables (le menu a pu changer depuis l'ajout) */
export function lignesPanier(articles: Article[], plats: Plat[]) {
  const parId = new Map(plats.map(p => [p.id, p]))
  const accDispo = new Set(plats.filter(p => p.categorie === 'Accompagnements' && p.du_jour && p.actif && !p.epuise).map(p => p.nom))
  const valides: LignePanier[] = []
  const retires: Article[] = []
  for (const a of articles) {
    const plat = parId.get(a.platId)
    const accOk = !plat?.avec_accompagnement || (a.accompagnement !== null && accDispo.has(a.accompagnement))
    if (plat && plat.actif && plat.du_jour && !plat.epuise && accOk) valides.push({ ...a, plat, total: plat.prix * a.quantite })
    else retires.push(a)
  }
  const nb = valides.reduce((s, l) => s + l.quantite, 0)
  const sousTotal = valides.reduce((s, l) => s + l.total, 0)
  return { valides, retires, nb, sousTotal }
}
