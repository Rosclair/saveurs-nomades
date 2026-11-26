import { useSyncExternalStore } from 'react'

/* Invitation à installer le site comme une application (PWA).
   L'évènement « beforeinstallprompt » peut arriver avant que React ait affiché la page :
   on l'écoute dès le chargement du module, importé dans main.tsx. */

type EvenementInstallation = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const CLE = 'sn-installation-fermee'

const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent
const ios = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)
const mobile = ios || /android|mobile/i.test(ua)

let invite: EvenementInstallation | null = null
let fermee = lireFermee()
let installee = estInstallee()
const abonnes = new Set<() => void>()

function lireFermee() {
  try { return localStorage.getItem(CLE) === '1' } catch { return false }
}

function estInstallee() {
  if (typeof window === 'undefined') return false
  return window.matchMedia?.('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true
}

export type EtatInstallation = {
  /** La bannière doit-elle être affichée ? */
  visible: boolean
  /** Le navigateur sait ouvrir sa fenêtre d'installation (Chrome, Edge, Samsung…) */
  direct: boolean
  ios: boolean
}

function calculer(): EtatInstallation {
  const direct = invite !== null
  return { visible: !fermee && !installee && (direct || mobile), direct, ios }
}

let instantane = calculer()

function prevenir() {
  instantane = calculer()
  abonnes.forEach((f) => f())
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault() // remplace la petite barre de Chrome par notre bannière
    invite = e as EvenementInstallation
    prevenir()
  })
  window.addEventListener('appinstalled', () => {
    installee = true
    invite = null
    prevenir()
  })
}

export function useInstallation() {
  return useSyncExternalStore(
    (f) => { abonnes.add(f); return () => abonnes.delete(f) },
    () => instantane,
    () => instantane,
  )
}

/** Ouvre la fenêtre d'installation du navigateur. Renvoie false s'il faut afficher le mode d'emploi. */
export async function installer(): Promise<boolean> {
  if (!invite) return false
  const e = invite
  invite = null
  await e.prompt()
  const { outcome } = await e.userChoice
  if (outcome === 'accepted') installee = true
  prevenir()
  return true
}

export function fermerInstallation() {
  fermee = true
  try { localStorage.setItem(CLE, '1') } catch { /* navigation privée */ }
  prevenir()
}

export function enregistrerServiceWorker() {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => { /* le site marche sans */ })
  })
}
