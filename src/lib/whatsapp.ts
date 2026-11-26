import { dateLongue, euros, heureFr, JOURS, jourMois } from './format'
import type { Commande, CommandeEnregistree, Config, LigneCommande, Plat, Restaurant } from './types'

export const lienWhatsApp = (numero: string, texte: string) =>
  `https://wa.me/${numero.replace(/\D/g, '')}?text=${encodeURIComponent(texte)}`

/** Lien de partage WhatsApp sans destinataire (statut, groupes, contacts) */
export const lienPartage = (texte: string) => `https://wa.me/?text=${encodeURIComponent(texte)}`

/** Numéro client → format international pour wa.me (06… → 336…) */
export function numeroInternational(t: string) {
  const d = t.replace(/\D/g, '')
  if (d.startsWith('00')) return d.slice(2)
  if (d.length === 10 && d.startsWith('0')) return '33' + d.slice(1)
  return d
}

const ligne = (l: LigneCommande) =>
  `• ${l.quantite} × ${l.nom}${l.accompagnement ? `, ${l.accompagnement.toLowerCase()}` : ''} : ${euros(l.prix * l.quantite)}`

type Formulaire = { nom: string; telephone: string; mode: 'retrait' | 'livraison'; zone: string; adresse: string; creneau: string; note: string }

/** Message envoyé par le client au restaurant */
export function messageCommande(r: Restaurant, c: CommandeEnregistree, f: Formulaire) {
  const cfg = r.config
  const lignes: string[] = [
    `Bonjour ${r.nom} ! 👋`,
    `Voici ma commande pour *${dateLongue(c.date_service)}* :`,
    ``,
    `*Commande ${c.reference}*`,
    ...c.lignes.map(ligne),
    ``,
  ]
  if (f.mode === 'retrait') {
    lignes.push(`🛍️ *Retrait à ${villeRetrait(cfg)}*${f.creneau ? `, créneau ${f.creneau}` : ''}`)
  } else {
    lignes.push(`🛵 *Livraison à ${f.zone}*`, `📍 ${f.adresse.trim()}`)
    if (f.creneau) lignes.push(`🕐 Créneau souhaité : ${f.creneau}`)
  }
  lignes.push(``)
  if (f.mode === 'livraison') {
    lignes.push(`Sous-total : ${euros(c.sous_total)}`)
    lignes.push(`Livraison : ${c.frais_livraison === null ? 'à confirmer' : euros(c.frais_livraison)}`)
  }
  lignes.push(`*Total : ${euros(c.total)}${f.mode === 'livraison' && c.frais_livraison === null ? ' + livraison' : ''}*`)
  if (c.acompte > 0) lignes.push(`Acompte à régler (${r.acompte_pourcent} %) : ${euros(c.acompte)}`)
  lignes.push(``, `👤 ${f.nom.trim()}, ${f.telephone.trim()}`)
  if (f.note.trim()) lignes.push(`📝 ${f.note.trim()}`)
  lignes.push(``, c.acompte > 0
    ? `Merci de me confirmer la commande et de m'indiquer comment régler l'acompte 🙏`
    : `Merci de me confirmer la commande 🙏`)
  return lignes.join('\n')
}

export const villeRetrait = (c: Config) => {
  const a = c.adresse_retrait || ''
  const m = a.match(/\d{5}\s+(.+)$/)
  return m ? m[1] : 'Éragny'
}

export const messageQuestion = (r: Restaurant) => `Bonjour ${r.nom} ! J'ai une question : `

export const messageAbonnement = (r: Restaurant) =>
  `Bonjour ${r.nom} ! Je souhaite recevoir le menu du samedi chaque semaine sur WhatsApp 😊`

export const messageDernieresParts = (r: Restaurant, date: string) =>
  `Bonjour ${r.nom} ! Je n'ai pas pu commander à temps pour ${dateLongue(date)}. Vous reste-t-il quelques parts ? 😊`

/* ───────── Messages envoyés par la gérante au client (depuis l'espace gérante) ───────── */

const prenom = (nom: string) => nom.trim().split(/\s+/)[0]

export function messageAcompte(r: Restaurant, c: Commande) {
  const cfg = r.config
  const reste = c.total - c.acompte
  return [
    `Bonjour ${prenom(c.nom)} 😊`,
    `Merci pour votre commande ${c.reference} chez ${r.nom} pour ${dateLongue(c.date_service)} !`,
    ``,
    ...c.lignes.map(ligne),
    ...(c.mode === 'livraison' ? [`• Livraison ${c.zone} : ${c.frais_livraison === null ? 'tarif ci-dessous' : euros(c.frais_livraison)}`] : []),
    `*Total : ${euros(c.total)}*`,
    ``,
    `Pour valider la commande, merci de régler l'acompte de *${euros(c.acompte)}*.`,
    `Le reste (${euros(reste)}) se règle ${c.mode === 'retrait' ? `au retrait, samedi à partir de ${heureFr(cfg.retrait_des || '13:00')}` : 'à la livraison'}.`,
    ``,
    `À très vite !`,
  ].join('\n')
}

export function messageValidee(r: Restaurant, c: Commande) {
  return [
    `Bonjour ${prenom(c.nom)} ! Acompte bien reçu, merci 🙏`,
    `Votre commande ${c.reference} est validée pour ${dateLongue(c.date_service)}.`,
    c.mode === 'retrait'
      ? `Retrait à ${villeRetrait(r.config)}${c.creneau ? `, créneau ${c.creneau}` : ''}.`
      : `Livraison à ${c.zone}${c.creneau ? `, créneau ${c.creneau}` : ''}.`,
    `À samedi !`,
  ].join('\n')
}

export function messagePrete(r: Restaurant, c: Commande) {
  return c.mode === 'retrait'
    ? `Bonjour ${prenom(c.nom)} ! Votre commande ${c.reference} est prête 🍲 Vous pouvez venir la récupérer${r.config.adresse_retrait ? ` : ${r.config.adresse_retrait}` : ''}. Reste à régler : ${euros(c.total - c.acompte)}.`
    : `Bonjour ${prenom(c.nom)} ! Votre commande ${c.reference} part en livraison 🛵 Reste à régler à la réception : ${euros(c.total - c.acompte)}.`
}

/** Texte du menu prêt à publier (statut WhatsApp, Facebook) */
export function messageMenu(r: Restaurant, plats: Plat[], accompagnements: Plat[], date: string, url: string) {
  const cfg = r.config
  const special = plats.find(p => p.plat_du_chef)
  const autres = plats.filter(p => p !== special && p.categorie !== 'Boissons')
  const boissons = plats.filter(p => p.categorie === 'Boissons')
  const jl = cfg.jour_limite ?? 5
  return [
    `🍲 *Menu du ${dateLongue(date)}* · ${r.nom}`,
    ``,
    ...(special ? [`👑 Le spécial de la semaine : *${special.nom}* (${euros(special.prix)})`, ``] : []),
    ...autres.map(p => `• ${p.nom} : ${euros(p.prix)}`),
    ...(accompagnements.length ? [``, `Accompagnements au choix : ${accompagnements.map(a => a.nom.toLowerCase()).join(', ')}`] : []),
    ...boissons.map(p => `🥤 ${p.nom} : ${euros(p.prix)}`),
    ``,
    `⏰ Commandes jusqu'à ${JOURS[jl]} ${heureFr(cfg.heure_limite || '12:00')}`,
    `📍 Retrait à ${villeRetrait(cfg)} dès ${heureFr(cfg.retrait_des || '13:00')} ou livraison`,
    ``,
    `📲 Commandez en une minute : ${url}`,
  ].join('\n')
}

export const titreDate = (iso: string) => `samedi ${jourMois(iso)}`
