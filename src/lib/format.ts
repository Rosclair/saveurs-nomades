/** Prix en centimes → « 18 € » ou « 2,50 € » */
export function euros(centimes: number) {
  const entier = centimes % 100 === 0
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency', currency: 'EUR',
    minimumFractionDigits: entier ? 0 : 2, maximumFractionDigits: 2,
  }).format(centimes / 100)
}

/** Saisie « 18 », « 18,5 », « 18.50 € » → centimes (ou null) */
export function versCentimes(saisie: string): number | null {
  const s = saisie.replace(/[^\d,.]/g, '').replace(',', '.')
  if (!s) return null
  const v = Math.round(parseFloat(s) * 100)
  return Number.isFinite(v) && v >= 0 ? v : null
}

const dateUTC = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

/** « samedi 28 novembre » */
export const dateLongue = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(dateUTC(iso))

/** « 28 novembre » */
export const jourMois = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(dateUTC(iso))

/** « sam. 28 nov. » */
export const dateCourte = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(dateUTC(iso))

export const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']

/** « 20:00 » → « 20h », « 12:30 » → « 12h30 » */
export const heureFr = (h: string) => {
  const [a, b] = h.split(':')
  return `${Number(a)}h${b && b !== '00' ? b : ''}`
}

/** Durée restante lisible : « 2 j 4 h », « 5 h 12 min », « 8 min » */
export function duree(ms: number) {
  const min = Math.max(0, Math.floor(ms / 60000))
  const j = Math.floor(min / 1440)
  const h = Math.floor((min % 1440) / 60)
  const m = min % 60
  if (j > 0) return `${j} j ${h} h`
  if (h > 0) return `${h} h ${String(m).padStart(2, '0')} min`
  return `${m} min`
}

/** « il y a 5 min », « hier à 18h40 », « lun. à 10h12 » */
export function ilYa(iso: string, tz = 'Europe/Paris') {
  const t = new Date(iso).getTime()
  const diff = Date.now() - t
  if (diff < 60_000) return 'à l\'instant'
  if (diff < 3_600_000) return `il y a ${Math.floor(diff / 60_000)} min`
  const heure = new Intl.DateTimeFormat('fr-FR', { hour: 'numeric', minute: '2-digit', timeZone: tz }).format(t).replace(':', 'h')
  if (diff < 20 * 3_600_000) return `à ${heure}`
  const jour = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', timeZone: tz }).format(t)
  return `${jour} à ${heure}`
}

/** Pluriel simple : pl(2, 'plat') → « 2 plats » */
export const pl = (n: number, mot: string, pluriel = mot + 's') => `${n} ${n > 1 ? pluriel : mot}`

/** Numéro tel qu'affiché → lien tel: */
export const lienTel = (t: string) => `tel:${t.replace(/[^\d+]/g, '')}`
