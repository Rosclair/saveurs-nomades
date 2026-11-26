import { useEffect, useRef, useState } from 'react'
import { euros, pl } from '../lib/format'
import { lignesPanier } from '../lib/menu'
import { panier, usePanier } from '../lib/panier'
import { lien } from '../lib/route'
import type { Plat, Restaurant } from '../lib/types'
import { Icone, Logo, miniature, PhotoPlat, Stepper, Vapeur } from './ui'

/* ───────────── En-tête ───────────── */

export function Entete({ r, plats }: { r: Restaurant | null; plats: Plat[] }) {
  const articles = usePanier()
  const { nb, sousTotal } = lignesPanier(articles, plats)
  const [defile, setDefile] = useState(false)
  useEffect(() => {
    const f = () => setDefile(window.scrollY > 24)
    f()
    window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])
  const annonce = r?.config.annonce?.trim()
  return (
    <>
      {annonce && (
        <a {...lien('/', 'menu')} className="block bg-brun px-4 py-2.5 text-center text-[0.93rem] leading-snug text-creme/90 transition hover:text-creme">
          <Icone nom="feu" className="mr-1.5 inline h-4 w-4 -translate-y-px text-sable" />
          {annonce}
        </a>
      )}
      <header className={`sticky top-0 z-40 transition-all duration-300 ${defile ? 'bg-creme/92 shadow-[0_1px_0_rgba(71,42,22,.1)] backdrop-blur-xl' : 'bg-creme'}`}>
        <div className="mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between gap-4 px-5">
          <a {...lien('/')} aria-label="Saveurs Nomades, accueil"><Logo /></a>
          <nav aria-label="Navigation principale" className="hidden items-center gap-7 text-[0.98rem] font-medium text-brun-2 lg:flex">
            <a {...lien('/', 'menu')} className="hover:text-terre">Le menu</a>
            <a {...lien('/', 'commander')} className="hover:text-terre">Comment commander</a>
            <a {...lien('/', 'livraison')} className="hover:text-terre">Retrait et livraison</a>
            <a {...lien('/', 'questions')} className="hover:text-terre">Questions</a>
          </nav>
          <a {...lien(nb > 0 ? '/commande' : '/', nb > 0 ? undefined : 'menu')}
            className="relative inline-flex shrink-0 items-center gap-2 rounded-full bg-brun py-2.5 pl-3.5 pr-4 text-[0.95rem] font-semibold text-creme sm:pl-4 sm:pr-5 shadow-[0_8px_20px_-10px_rgba(71,42,22,.8)] transition hover:bg-terre">
            <Icone nom="panier" className="h-5 w-5" />
            <span className="hidden sm:inline">Ma commande</span>
            {nb > 0
              ? <span key={nb} className="pop tabular font-cond text-[1.05rem] font-extrabold text-sable-clair">{euros(sousTotal)}</span>
              : <span className="sm:hidden">Commander</span>}
            {nb > 0 && <span key={`n${nb}`} className="pop absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-braise px-1 font-cond text-[0.8rem] font-extrabold text-white">{nb}</span>}
          </a>
        </div>
      </header>
    </>
  )
}

/* ───────────── Barre « Ma commande » (bas d'écran) ───────────── */

export function BarrePanier({ plats, cachee = false }: { plats: Plat[]; cachee?: boolean }) {
  const articles = usePanier()
  const { nb, sousTotal } = lignesPanier(articles, plats)
  if (nb === 0 || cachee) return null
  return (
    <div className="fixed inset-x-3 bottom-3 z-40 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[24rem]" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
      <a {...lien('/commande')} className="glisse flex items-center gap-4 rounded-[1.4rem] bg-brun p-2.5 pl-5 text-creme shadow-[0_18px_40px_-14px_rgba(71,42,22,.9)] ring-1 ring-white/10">
        <span className="min-w-0 flex-1">
          <span className="block text-[0.82rem] text-creme/65">Ma commande, {pl(nb, 'plat')}</span>
          <span key={sousTotal} className="pop block font-cond text-[1.6rem] font-extrabold leading-tight text-sable-clair tabular">{euros(sousTotal)}</span>
        </span>
        <span className="rounded-2xl bg-sable px-6 py-3.5 font-semibold text-brun">Valider</span>
      </a>
    </div>
  )
}

/* ───────────── Fenêtre d'ajout d'un plat (choix de l'accompagnement) ───────────── */

export function AjoutPlat({ plat, accompagnements, onFermer, onAjoute }: {
  plat: Plat; accompagnements: Plat[]; onFermer: () => void; onAjoute: (texte: string) => void
}) {
  const [acc, setAcc] = useState<string | null>(null)
  const [q, setQ] = useState(1)
  const boite = useRef<HTMLDivElement>(null)
  const besoinAcc = plat.avec_accompagnement && accompagnements.length > 0

  useEffect(() => {
    const avant = document.activeElement as HTMLElement | null
    boite.current?.focus()
    const html = document.documentElement
    const ancien = html.style.overflow
    html.style.overflow = 'hidden'
    const touche = (e: KeyboardEvent) => { if (e.key === 'Escape') onFermer() }
    window.addEventListener('keydown', touche)
    return () => {
      html.style.overflow = ancien
      window.removeEventListener('keydown', touche)
      avant?.focus?.()
    }
  }, [onFermer])

  function ajouter() {
    if (besoinAcc && !acc) return
    panier.ajouter(plat.id, besoinAcc ? acc : null, q)
    onAjoute(`${q > 1 ? `${q} × ` : ''}${plat.nom} ${q > 1 ? 'ajoutés' : 'ajouté'} à votre commande`)
    onFermer()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="ajout-titre">
      <div className="fond-apparait absolute inset-0 bg-brun/60 backdrop-blur-[2px]" onClick={onFermer} />
      <div ref={boite} tabIndex={-1}
        className="feuille-monte relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[2rem] bg-creme shadow-2xl outline-none sm:rounded-[2rem]">
        <div className="relative">
          <PhotoPlat src={plat.photo_url} alt={plat.nom} className="h-52 w-full sm:h-60" eager />
          <button onClick={onFermer} aria-label="Fermer" className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-creme/95 text-brun shadow-lg">
            <Icone nom="croix" className="h-5 w-5" />
          </button>
          <span className="absolute left-1/2 top-2 h-1.5 w-12 -translate-x-1/2 rounded-full bg-creme/80 sm:hidden" />
        </div>
        <div className="px-6 pb-4 pt-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="ajout-titre" className="font-display text-[1.7rem] font-black leading-tight text-brun">{plat.nom}</h2>
              {plat.origine && <p className="mt-1 flex items-center gap-1.5 text-[0.9rem] text-brun-3"><Icone nom="pin" className="h-4 w-4" />{plat.origine}</p>}
            </div>
            <p className="shrink-0 font-cond text-[1.9rem] font-extrabold leading-none text-terre">{euros(plat.prix)}</p>
          </div>
          {plat.description && <p className="mt-3 leading-relaxed text-brun-2">{plat.description}</p>}
          {plat.histoire && <p className="mt-2 font-display text-[0.95rem] italic text-brun-3">{plat.histoire}</p>}

          {besoinAcc && (
            <fieldset className="mt-6">
              <legend className="font-semibold text-brun">Votre accompagnement <span className="font-normal text-brun-3">(inclus)</span></legend>
              <div className="mt-3 grid grid-cols-3 gap-2.5">
                {accompagnements.map(a => {
                  const choisi = acc === a.nom
                  return (
                    <label key={a.id} className={`relative flex cursor-pointer flex-col items-center gap-2 rounded-2xl p-2.5 pb-3 text-center transition ${choisi ? 'bg-white ring-2 ring-braise' : 'bg-white/60 ring-1 ring-brun/10 hover:ring-brun/30'}`}>
                      <input type="radio" name="accompagnement" value={a.nom} checked={choisi} onChange={() => setAcc(a.nom)} className="sr-only" />
                      <img src={miniature(a.photo_url) ?? ''} alt="" className="h-16 w-16 rounded-full object-cover" />
                      <span className="text-[0.88rem] font-semibold leading-tight text-brun">{a.nom}</span>
                      {choisi && <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-braise text-white"><Icone nom="check" className="h-4 w-4" /></span>}
                    </label>
                  )
                })}
              </div>
            </fieldset>
          )}

          <div className="mt-6 flex items-center justify-between">
            <span className="font-semibold text-brun">Quantité</span>
            <Stepper valeur={q} onMoins={() => setQ(v => Math.max(1, v - 1))} onPlus={() => setQ(v => Math.min(30, v + 1))} label="plat" />
          </div>
        </div>
        <div className="sticky bottom-0 border-t border-brun/10 bg-creme/95 px-6 py-4 backdrop-blur" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
          <button onClick={ajouter} disabled={besoinAcc && !acc}
            className="flex w-full items-center justify-between gap-3 rounded-2xl bg-terre px-6 py-4 text-left font-semibold text-white shadow-[0_12px_24px_-12px_rgba(169,86,42,.9)] transition hover:bg-terre-fonce disabled:bg-brun-3/60 disabled:shadow-none">
            <span>{besoinAcc && !acc ? 'Choisissez un accompagnement' : 'Ajouter à ma commande'}</span>
            <span className="font-cond text-[1.35rem] font-extrabold tabular">{euros(plat.prix * q)}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

/* ───────────── Petit message de confirmation ───────────── */

export function Toast({ texte, onFin }: { texte: string | null; onFin: () => void }) {
  useEffect(() => {
    if (!texte) return
    const t = setTimeout(onFin, 2600)
    return () => clearTimeout(t)
  }, [texte, onFin])
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-28 z-50 flex justify-center px-4 sm:bottom-32">
      {texte && (
        <p key={texte} className="glisse flex items-center gap-2.5 rounded-full bg-olive px-5 py-3 text-[0.95rem] font-medium text-creme shadow-xl">
          <span className="grid h-6 w-6 place-items-center rounded-full bg-creme/20"><Icone nom="check" className="h-4 w-4" /></span>
          {texte}
        </p>
      )}
    </div>
  )
}

/* ───────────── Chargement ───────────── */

export function Chargement({ erreur }: { erreur?: string | null }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-creme px-6 text-center">
      <div className="flex flex-col items-center">
        <div className="relative h-40 w-56">
          <Vapeur className="absolute bottom-[42%] left-[42%] h-24 w-16" />
          <img src="/img/marmite.webp" alt="" className="absolute bottom-0 left-0 w-full" />
        </div>
        {erreur
          ? <>
              <p className="mt-6 max-w-xs text-brun-2">{erreur}</p>
              <button onClick={() => window.location.reload()} className="mt-4 rounded-full bg-brun px-6 py-3 font-semibold text-creme">Réessayer</button>
            </>
          : <p className="mt-6 font-display italic text-brun-2">On allume le feu sous la marmite…</p>}
      </div>
    </div>
  )
}
