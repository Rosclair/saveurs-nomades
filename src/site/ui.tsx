import type { ReactNode } from 'react'
import { euros } from '../lib/format'

/* ───────────── Icônes (trait 1.8, 24×24) ───────────── */
export type NomIcone =
  | 'pin' | 'horloge' | 'check' | 'plus' | 'moins' | 'croix' | 'sac' | 'scooter' | 'couronne' | 'coeur' | 'coeur-plein'
  | 'retour' | 'tel' | 'partage' | 'copie' | 'imprimer' | 'feu' | 'feuille' | 'etoile' | 'calendrier' | 'panier'
  | 'cuillere' | 'fleche' | 'oeil' | 'deconnexion' | 'reglages' | 'liste' | 'marmite' | 'carte' | 'cloche' | 'poubelle' | 'crayon' | 'photo' | 'installer' | 'partage-ios' | 'points'

export function Icone({ nom, className = 'h-5 w-5' }: { nom: NomIcone; className?: string }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {nom === 'pin' && <g {...p}><path d="M12 21s7-6.2 7-11.6A7 7 0 0 0 5 9.4C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.4" /></g>}
      {nom === 'horloge' && <g {...p}><circle cx="12" cy="12" r="8.6" /><path d="M12 7.5V12l3 2" /></g>}
      {nom === 'check' && <g {...p}><path d="M5 12.5l4.4 4.4L19 7.4" /></g>}
      {nom === 'plus' && <g {...p}><path d="M12 5v14M5 12h14" /></g>}
      {nom === 'moins' && <g {...p}><path d="M5 12h14" /></g>}
      {nom === 'croix' && <g {...p}><path d="M6 6l12 12M18 6L6 18" /></g>}
      {nom === 'sac' && <g {...p}><path d="M5.5 8h13l-1 12.5h-11z" /><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5" /></g>}
      {nom === 'scooter' && <g {...p}><circle cx="6" cy="17" r="2.5" /><circle cx="18" cy="17" r="2.5" /><path d="M8.5 17h6.5l2-6h-4M15 5h2.5l1.5 6M4 12.5h6l1.5 4.5" /></g>}
      {nom === 'couronne' && <path fill="currentColor" d="M3.5 8.2l4.2 3.4L12 5l4.3 6.6 4.2-3.4-1.6 10.1H5.1zM5.4 19.6h13.2v1.6H5.4z" />}
      {nom === 'coeur' && <g {...p}><path d="M12 20s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z" /></g>}
      {nom === 'coeur-plein' && <path fill="currentColor" d="M12 20.4s-8-4.6-8-10.5a4.6 4.6 0 0 1 8-3.1 4.6 4.6 0 0 1 8 3.1c0 5.9-8 10.5-8 10.5z" />}
      {nom === 'retour' && <g {...p}><path d="M19 12H5M11 6l-6 6 6 6" /></g>}
      {nom === 'fleche' && <g {...p}><path d="M5 12h14M13 6l6 6-6 6" /></g>}
      {nom === 'tel' && <g {...p}><path d="M5 4h3.6l1.8 4.6-2.3 1.4a11 11 0 0 0 5.9 5.9l1.4-2.3 4.6 1.8V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" /></g>}
      {nom === 'partage' && <g {...p}><circle cx="18" cy="5.5" r="2.4" /><circle cx="6" cy="12" r="2.4" /><circle cx="18" cy="18.5" r="2.4" /><path d="M8.2 10.9l7.6-4.2M8.2 13.1l7.6 4.2" /></g>}
      {nom === 'copie' && <g {...p}><rect x="8.5" y="8.5" width="11" height="11" rx="2.2" /><path d="M15.5 8.5V6.2a1.7 1.7 0 0 0-1.7-1.7H6.2a1.7 1.7 0 0 0-1.7 1.7v7.6a1.7 1.7 0 0 0 1.7 1.7h2.3" /></g>}
      {nom === 'imprimer' && <g {...p}><path d="M7 9V3.5h10V9M7 17.5H5a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 5 9.5h14a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5h-2" /><path d="M7 14h10v6.5H7z" /></g>}
      {nom === 'feu' && <path fill="currentColor" d="M12.6 2.4c.5 3.1-1.5 4.7-3 6.4C8.2 10.3 6.8 12 6.8 14.7A5.3 5.3 0 0 0 12.1 20a5.7 5.7 0 0 0 5.9-5.7c0-3.4-2.1-5.1-3.1-6.8-.6 1.4-1.4 2.4-2.5 2.9.6-2.9.8-5.7.2-8z" />}
      {nom === 'feuille' && <g {...p}><path d="M5 19c0-8 5-13.5 14-14-.4 9-6 14-14 14z" /><path d="M5 19l7.5-7.5" /></g>}
      {nom === 'etoile' && <path fill="currentColor" d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />}
      {nom === 'calendrier' && <g {...p}><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></g>}
      {nom === 'panier' && <g {...p}><path d="M3.5 5h2.2l2.2 10.2h10l2-7.4H7" /><circle cx="9.5" cy="19.3" r="1.4" /><circle cx="16.5" cy="19.3" r="1.4" /></g>}
      {nom === 'cuillere' && <g {...p}><ellipse cx="8.5" cy="7" rx="3" ry="4.2" /><path d="M9.6 11l8.9 9" /></g>}
      {nom === 'oeil' && <g {...p}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.8" /></g>}
      {nom === 'deconnexion' && <g {...p}><path d="M14.5 4.5h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-3M10 16.5L5.5 12 10 7.5M5.5 12H15" /></g>}
      {nom === 'reglages' && <g {...p}><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2.2" /><circle cx="8" cy="17" r="2.2" /></g>}
      {nom === 'liste' && <g {...p}><path d="M9 6.5h11M9 12h11M9 17.5h11" /><circle cx="4.8" cy="6.5" r="1" /><circle cx="4.8" cy="12" r="1" /><circle cx="4.8" cy="17.5" r="1" /></g>}
      {nom === 'marmite' && <g {...p}><path d="M4.5 10.5h15v4.5a5 5 0 0 1-5 5h-5a5 5 0 0 1-5-5z" /><path d="M3 12h1.5M19.5 12H21M6.5 10.5a5.5 3 0 0 1 11 0M12 6V4.5" /></g>}
      {nom === 'carte' && <g {...p}><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" /><path d="M9 9h6M9 13h6" /></g>}
      {nom === 'cloche' && <g {...p}><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2.2 2.2 0 0 0 4 0" /></g>}
      {nom === 'poubelle' && <g {...p}><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" /></g>}
      {nom === 'crayon' && <g {...p}><path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5z" /></g>}
      {nom === 'installer' && <g {...p}><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" /><path d="M12 7.5v7M9 11.8l3 3 3-3M10.5 18.5h3" /></g>}
      {nom === 'partage-ios' && <g {...p}><path d="M12 3.5v11M8.5 7L12 3.5 15.5 7" /><path d="M8 10.5H6.5a1.5 1.5 0 0 0-1.5 1.5v7a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5H16" /></g>}
      {nom === 'points' && <g fill="currentColor"><circle cx="12" cy="5.5" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="12" cy="18.5" r="1.7" /></g>}
      {nom === 'photo' && <g {...p}><rect x="3" y="6" width="18" height="14" rx="2.5" /><circle cx="12" cy="13" r="3.4" /><path d="M8.5 6l1.5-2.5h4L15.5 6" /></g>}
    </svg>
  )
}

export function IconeWhatsApp({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.06 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.48.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.04 21.5h-.01a9.43 9.43 0 0 1-4.8-1.32l-.35-.2-3.57.93.96-3.48-.23-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.24-9.44 9.45-9.44 2.52 0 4.9.99 6.68 2.77a9.38 9.38 0 0 1 2.76 6.68c0 5.21-4.24 9.44-9.45 9.44zm8.04-17.48A11.3 11.3 0 0 0 12.04.7C5.77.7.67 5.8.67 12.06c0 2 .52 3.96 1.52 5.68L.57 23.3l5.7-1.5a11.33 11.33 0 0 0 5.77 1.47h.01c6.26 0 11.36-5.1 11.36-11.36 0-3.04-1.18-5.89-3.33-8.04z" />
    </svg>
  )
}

export function IconeFacebook({ className = 'h-5 w-5' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3a21 21 0 0 0-2.4-.1c-2.4 0-4 1.4-4 4.1v2.2H7.6v3h2.6V21z" /></svg>
}

export function IconeInstagram({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.3" cy="6.7" r=".9" fill="currentColor" stroke="none" />
    </svg>
  )
}

/* ───────────── Identité ───────────── */

export function Logo({ clair = false, petit = false }: { clair?: boolean; petit?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <img src="/img/logo-192.webp" alt="" width={44} height={44}
        className={`${petit ? 'h-9 w-9' : 'h-11 w-11'} shrink-0 rounded-full shadow-[0_2px_10px_-4px_rgba(71,42,22,.5)] ring-1 ${clair ? 'ring-creme/20' : 'ring-brun/10'}`} />
      <span className="leading-none">
        <span className={`block whitespace-nowrap font-display ${petit ? 'text-[1.02rem]' : 'text-[1.08rem] sm:text-[1.15rem]'} font-black tracking-tight ${clair ? 'text-creme' : 'text-brun'}`}>Saveurs Nomades</span>
        {!petit && <span className={`mt-1 hidden whitespace-nowrap text-[0.78rem] font-medium min-[420px]:block ${clair ? 'text-creme/65' : 'text-brun-3'}`}>Une recette, mille voyages.</span>}
      </span>
    </span>
  )
}

/** Pastille de prix, comme sur les affiches de la semaine */
export function Pastille({ prix, taille = 'md', className = '' }: { prix: number; taille?: 'sm' | 'md' | 'lg'; className?: string }) {
  const t = { sm: 'h-11 w-11 text-[1.05rem]', md: 'h-14 w-14 text-[1.35rem]', lg: 'h-[4.6rem] w-[4.6rem] text-[1.8rem]' }[taille]
  return (
    <span className={`pastille grid ${t} shrink-0 place-items-center rounded-full bg-sable-clair font-cond font-extrabold leading-none text-brun shadow-[0_6px_16px_-8px_rgba(71,42,22,.6)] ring-[3px] ring-creme ${className}`}>
      {euros(prix).replace(/\s/g, '')}
    </span>
  )
}

/** Bandeau au pinceau vert (date, noms de plats), repris des affiches */
export function Pinceau({ children, couleur = 'olive', className = '' }: { children: ReactNode; couleur?: 'olive' | 'braise' | 'brun'; className?: string }) {
  const fill = { olive: '#5f6a31', braise: '#d75415', brun: '#472a16' }[couleur]
  return (
    <span className={`relative inline-flex items-center justify-center px-4 py-1 ${className}`}>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden="true">
        <path fill={fill} d="M7 13C34 6 86 10 126 7c46-3 104 1 164-1 5 6 6 14 2 22 6 6 4 17-2 23-58 4-128-1-188 3-36 2-66-2-94-1-5-8-2-16-6-22 4-7 0-13 5-18z" />
        <path fill={fill} opacity=".55" d="M2 22c3-1 4 3 1 4zM295 36c3 0 4 3 1 4zM290 52c4 0 5 3 1 3z" />
      </svg>
      <span className="relative whitespace-nowrap font-cond font-extrabold uppercase leading-none tracking-wide text-creme">{children}</span>
    </span>
  )
}

/** Les trois rubans de vapeur du logo, animés */
export function Vapeur({ className = '' }: { className?: string }) {
  return (
    <svg className={`vapeur ${className}`} viewBox="0 0 120 170" aria-hidden="true">
      <path className="ruban r1" fill="#b85d28" d="M30 168c-14-20 8-38 0-60-7-19-18-36 4-62 0 22 13 36 12 58-1 25-21 38-16 64z" />
      <path className="ruban r2" fill="#636c35" d="M58 166c-16-24 10-46 2-72-6-21-12-48 22-90-6 33 9 51 7 81-2 32-30 47-31 81z" />
      <path className="ruban r3" fill="#d9822b" d="M84 166c-10-16 6-30 1-48-4-15-6-28 14-46-3 18 6 28 4 46-1 21-17 30-19 48z" />
      <g fill="#df9d24">
        <circle className="grain g1" cx="104" cy="92" r="3.2" />
        <circle className="grain g2" cx="96" cy="60" r="2.6" />
        <circle className="grain g3" cx="110" cy="70" r="2.2" />
        <circle className="grain g4" cx="88" cy="40" r="2.4" />
      </g>
    </svg>
  )
}

export function Stepper({ valeur, onMoins, onPlus, sombre = false, petit = false, label = '' }: {
  valeur: number; onMoins: () => void; onPlus: () => void; sombre?: boolean; petit?: boolean; label?: string
}) {
  const t = petit ? 'h-9 w-9' : 'h-11 w-11'
  const b = sombre ? 'bg-creme/12 text-creme hover:bg-creme/20' : 'bg-creme-2 text-brun hover:bg-paille'
  return (
    <div className={`inline-flex items-center gap-1 rounded-full p-1 ${sombre ? 'ring-1 ring-creme/20' : 'bg-white/70 ring-1 ring-brun/10'}`}>
      <button type="button" onClick={onMoins} aria-label={`Retirer un${label ? ` ${label}` : ''}`} className={`${t} ${b} grid place-items-center rounded-full transition`}>
        <Icone nom="moins" className="h-4 w-4" />
      </button>
      <span key={valeur} className="pop min-w-7 text-center font-cond text-lg font-extrabold tabular-nums" aria-live="polite">{valeur}</span>
      <button type="button" onClick={onPlus} aria-label={`Ajouter un${label ? ` ${label}` : ''}`} className={`${t} ${b} grid place-items-center rounded-full transition`}>
        <Icone nom="plus" className="h-4 w-4" />
      </button>
    </div>
  )
}

/** Image de plat avec repli (motif natte) si aucune photo */
export function PhotoPlat({ src, alt, className = '', eager = false }: { src: string | null; alt: string; className?: string; eager?: boolean }) {
  if (!src) return <div className={`natte grid place-items-center ${className}`}><span className="rounded-full bg-creme px-3 py-1 font-display text-sm font-bold text-brun">{alt}</span></div>
  return <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" className={`object-cover ${className}`} />
}

/** Miniature carrée d'une photo locale (/photos/x.webp → /photos/x-mini.webp) */
export const miniature = (url: string | null) =>
  url && url.startsWith('/photos/') && !url.endsWith('-mini.webp') ? url.replace('.webp', '-mini.webp') : url

export const champ = 'w-full rounded-2xl border-0 bg-white px-4 py-3.5 text-[1.02rem] text-brun ring-1 ring-brun/15 placeholder:text-brun-3/70 focus:outline-none focus:ring-2 focus:ring-sable'
