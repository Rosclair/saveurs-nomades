import { useEffect, useState } from 'react'
import type { Config } from './types'

const JOURS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** Date et heure murales dans un fuseau donné */
export function heureLocale(date: Date, tz: string) {
  const f = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short', hour12: false,
  })
  const p = Object.fromEntries(f.formatToParts(date).map(x => [x.type, x.value]))
  const h = p.hour === '24' ? 0 : Number(p.hour)
  return { iso: `${p.year}-${p.month}-${p.day}`, jour: JOURS_EN.indexOf(p.weekday), h, m: Number(p.minute), s: Number(p.second) }
}

export function ajouterJours(iso: string, n: number) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

/** Heure murale (date + « HH:MM ») dans le fuseau → instant réel */
export function instant(iso: string, hhmm: string, tz: string): Date {
  const [y, mo, d] = iso.split('-').map(Number)
  const [hh, mi] = hhmm.split(':').map(Number)
  const voulu = Date.UTC(y, mo - 1, d, hh, mi)
  const decalage = (t: number) => {
    const p = heureLocale(new Date(t), tz)
    const [py, pm, pd] = p.iso.split('-').map(Number)
    return Date.UTC(py, pm - 1, pd, p.h, p.m, p.s) - t
  }
  let t = voulu - decalage(voulu)
  t = voulu - decalage(t)
  return new Date(t)
}

export const fuseau = (c: Config) => c.fuseau || 'Europe/Paris'

/**
 * Prochain jour de service et date limite de commande (même calcul que la fonction SQL resto_prochain_service).
 * Ex. service le samedi, limite le vendredi à 20h : jeudi soir → samedi qui vient ; vendredi 21h → samedi suivant.
 */
export function prochainService(c: Config, maintenant = new Date()) {
  const tz = fuseau(c)
  const js = c.jour_service ?? 6
  const jl = c.jour_limite ?? 5
  const hl = c.heure_limite || '12:00'
  const ecart = ((js - jl) % 7 + 7) % 7
  const t = heureLocale(maintenant, tz)
  let date = ajouterJours(t.iso, ((js - t.jour) % 7 + 7) % 7)
  let limite = instant(ajouterJours(date, -ecart), hl, tz)
  if (maintenant >= limite) {
    date = ajouterJours(date, 7)
    limite = instant(ajouterJours(date, -ecart), hl, tz)
  }
  // Le samedi qui vient d'être fermé n'est pas encore passé : on peut proposer de demander les dernières parts
  const precedent = ajouterJours(date, -7)
  const dernieresParts = precedent >= t.iso ? precedent : null
  return { date, limite, aujourdhui: t.iso, dernieresParts }
}

/** Rafraîchit l'heure courante régulièrement (compte à rebours) */
export function useMaintenant(intervalle = 1000) {
  const [maintenant, setMaintenant] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setMaintenant(new Date()), intervalle)
    return () => clearInterval(id)
  }, [intervalle])
  return maintenant
}

/** Position (0 → 1) d'un instant dans la semaine lundi 0h → dimanche 24h, heure murale */
export function positionSemaine(date: Date, tz: string) {
  const t = heureLocale(date, tz)
  const jourLundi = (t.jour + 6) % 7
  return (jourLundi * 1440 + t.h * 60 + t.m) / (7 * 1440)
}
