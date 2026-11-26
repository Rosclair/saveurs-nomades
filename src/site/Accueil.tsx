import { useCallback, useEffect, useMemo, useState } from 'react'
import { lireHistorique } from '../lib/client'
import { useDonnees } from '../lib/donnees'
import { dateLongue, duree, euros, heureFr, JOURS, jourMois } from '../lib/format'
import { lignesPanier, menuSemaine } from '../lib/menu'
import { cleArticle, panier, quantitePlat, usePanier } from '../lib/panier'
import { prochainService, useMaintenant } from '../lib/semaine'
import type { Plat, Restaurant } from '../lib/types'
import { lienWhatsApp, messageDernieresParts, messageQuestion } from '../lib/whatsapp'
import { AjoutPlat, BarrePanier, Chargement, Entete, Toast } from './Commun'
import { CommentCommander, Envies, FaitMaison, Pied, Questions, RetraitLivraison } from './Sections'
import { BanniereInstallation } from './Installation'
import { Icone, IconeWhatsApp, miniature, Pastille, PhotoPlat, Pinceau, Stepper, Vapeur } from './ui'

export default function Accueil() {
  const { donnees, erreur } = useDonnees()
  const [ajout, setAjout] = useState<Plat | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const finToast = useCallback(() => setToast(null), [])
  const fermerAjout = useCallback(() => setAjout(null), [])

  // Liens directs (#menu, #livraison…) une fois le contenu affiché
  useEffect(() => {
    if (!donnees || !window.location.hash) return
    const id = decodeURIComponent(window.location.hash.slice(1))
    const t = setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 120)
    return () => clearTimeout(t)
  }, [donnees])

  const articles = usePanier()
  if (!donnees) return <Chargement erreur={erreur} />
  const { restaurant: r, plats } = donnees
  const menu = menuSemaine(plats)

  return (
    <div className="pb-28 sm:pb-0">
      <Entete r={r} plats={plats} />
      <main>
        <Hero r={r} plats={[menu.special, ...menu.autres].filter((p): p is Plat => Boolean(p))} onChoisir={setAjout} />
        <Menu r={r} menu={menu} plats={plats} onAjouter={setAjout} onToast={setToast} />
        <CommentCommander r={r} />
        <RetraitLivraison r={r} />
        <FaitMaison />
        <Envies plats={menu.catalogue} onToast={setToast} />
        <Questions r={r} />
      </main>
      <Pied r={r} />
      <BarrePanier plats={plats} cachee={Boolean(ajout)} />
      <BanniereInstallation auDessusDuPanier={lignesPanier(articles, plats).nb > 0 && !ajout} />
      {ajout && <AjoutPlat plat={ajout} accompagnements={menu.accompagnements} onFermer={fermerAjout} onAjoute={setToast} />}
      <Toast texte={toast} onFin={finToast} />
    </div>
  )
}

/* ───────────── Haut de page : l'affiche du samedi, vivante ───────────── */

function Hero({ r, plats, onChoisir }: { r: Restaurant; plats: Plat[]; onChoisir: (p: Plat) => void }) {
  const cfg = r.config
  const maintenant = useMaintenant(15_000)
  const service = prochainService(cfg, maintenant)
  const ouvert = cfg.commandes_ouvertes !== false
  const restant = service.limite.getTime() - maintenant.getTime()
  const urgent = restant < 6 * 3600_000
  const jl = cfg.jour_limite ?? 5
  const limiteTexte = `${JOURS[jl]} ${heureFr(cfg.heure_limite || '12:00')}`

  return (
    <section id="haut" className="relative overflow-hidden">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-14 pt-7 md:grid-cols-[1fr_1.02fr] md:gap-8 md:pb-24 md:pt-12">
        <div className="relative z-10">
          {ouvert
            ? <p className="flex items-center gap-2.5 font-semibold text-olive"><span className="pulse-point h-2.5 w-2.5 rounded-full bg-olive" />Commandes ouvertes</p>
            : <p className="flex items-center gap-2.5 font-semibold text-braise"><span className="h-2.5 w-2.5 rounded-full bg-braise" />Pas de commandes cette semaine</p>}

          <h1 className="mt-4 font-display leading-[0.95] tracking-tight text-brun">
            <span className="block text-[1.85rem] font-normal italic text-braise sm:text-[2.3rem]">Menu du</span>
            <span className="block text-[3.4rem] font-black sm:text-[4.6rem] lg:text-[5.4rem]">samedi</span>
            <Pinceau className="mt-3 px-6 py-2 text-[1.9rem] sm:text-[2.4rem]">{jourMois(service.date)}</Pinceau>
          </h1>

          <div className="mt-8 md:hidden">
            <Plateau plats={plats.slice(0, 4)} onChoisir={onChoisir} />
          </div>

          <p className="mt-6 max-w-[34rem] text-[1.12rem] leading-relaxed text-brun-2">
            Cuisine camerounaise faite maison, avec amour, à Éragny (95). Commandez ici en une minute, puis récupérez
            votre commande samedi dès {heureFr(cfg.retrait_des || '13:00')} ou faites-vous livrer.
          </p>

          {ouvert && service.dernieresParts && (
            <a href={lienWhatsApp(r.whatsapp, messageDernieresParts(r, service.dernieresParts))} target="_blank" rel="noreferrer"
              className="mt-6 flex items-start gap-3 rounded-2xl bg-paille/70 p-4 text-[0.95rem] text-brun ring-1 ring-brun/10 transition hover:bg-paille">
              <Icone nom="feu" className="mt-0.5 h-5 w-5 shrink-0 text-braise" />
              <span>Les commandes pour {service.dernieresParts === service.aujourdhui ? 'aujourd\'hui' : dateLongue(service.dernieresParts)} sont closes. <strong className="font-semibold underline decoration-sable decoration-2 underline-offset-4">Demandez s'il reste des parts sur WhatsApp</strong></span>
            </a>
          )}

          {ouvert ? (
            <div className={`mt-6 flex items-center gap-4 rounded-[1.4rem] p-4 pr-5 text-creme ${urgent ? 'bg-braise' : 'bg-brun'}`}>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-creme/12"><Icone nom="horloge" className="h-6 w-6 text-sable-clair" /></span>
              <div className="min-w-0">
                <p className="text-[0.92rem] text-creme/75">Commandes jusqu'à {limiteTexte} pour {dateLongue(service.date)}</p>
                <p className="font-cond text-[1.75rem] font-extrabold leading-tight text-sable-clair tabular">Encore {duree(restant)}</p>
              </div>
            </div>
          ) : (
            <p className="mt-6 rounded-[1.4rem] bg-paille/70 p-5 text-brun-2">Saveurs Nomades fait une pause cette semaine. Écrivez-nous sur WhatsApp pour recevoir le prochain menu dès sa sortie.</p>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <a href="#menu" className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-terre px-7 py-4 text-[1.05rem] font-semibold text-white shadow-[0_14px_28px_-14px_rgba(169,86,42,.95)] transition hover:bg-terre-fonce">
              <Icone nom="cuillere" className="h-5 w-5" />
              {ouvert ? 'Composer ma commande' : 'Voir les plats'}
            </a>
            <a href={lienWhatsApp(r.whatsapp, messageQuestion(r))} target="_blank" rel="noreferrer"
              className="inline-flex items-center justify-center gap-2.5 rounded-2xl px-6 py-4 font-semibold text-brun ring-1 ring-brun/20 transition hover:bg-white/60">
              <IconeWhatsApp className="h-5 w-5 text-[#1fa855]" />
              Poser une question
            </a>
          </div>
        </div>

        <div className="hidden md:block">
          <Plateau plats={plats.slice(0, 4)} onChoisir={onChoisir} />
        </div>
      </div>
    </section>
  )
}

/** Les plats de la semaine sortent de la marmite du logo */
function Plateau({ plats, onChoisir }: { plats: Plat[]; onChoisir: (p: Plat) => void }) {
  const pos = [
    { l: '23%', t: '0%', w: '47%', d: '.1s', f: '0s' },
    { l: '72%', t: '7%', w: '27%', d: '.35s', f: '-2.5s' },
    { l: '0%', t: '30%', w: '27%', d: '.55s', f: '-4.5s' },
    { l: '74%', t: '41%', w: '24%', d: '.75s', f: '-1.2s' },
  ]
  return (
    <div className="relative mx-auto aspect-[35/37] w-full max-w-[33rem]" aria-label="Les plats de ce samedi">
      <div className="absolute left-[10%] top-[10%] h-[70%] w-[80%] rounded-full bg-paille/45 blur-2xl" aria-hidden="true" />
      <img src="/img/marmite.webp" alt="" width={588} height={293} className="sortie absolute bottom-0 left-[16%] w-[68%]" />
      <Vapeur className="absolute bottom-[24%] left-[38%] h-[30%] w-[19%]" />
      {plats.map((p, i) => {
        const s = pos[i]
        return (
          <button key={p.id} type="button" onClick={() => onChoisir(p)} aria-label={`${p.nom}, ${euros(p.prix)}`}
            className="sortie group absolute flex flex-col items-center text-center" style={{ left: s.l, top: s.t, width: s.w, ['--d' as string]: s.d }}>
            <span className="flotte relative block w-full" style={{ ['--f' as string]: s.f }}>
              <img src={miniature(p.photo_url) ?? ''} alt="" width={280} height={280}
                className="aspect-square w-full rounded-full object-cover shadow-[0_22px_40px_-20px_rgba(71,42,22,.85)] ring-[5px] ring-creme transition duration-300 group-hover:scale-[1.03]" />
              <Pastille prix={p.prix} taille={i === 0 ? 'lg' : 'sm'} className="absolute -right-1 bottom-[6%]" />
              {i === 0 && p.plat_du_chef && (
                <span className="absolute -top-1 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-braise px-3 py-1 font-cond text-[0.95rem] font-extrabold uppercase tracking-wide text-white shadow-lg">
                  <Icone nom="couronne" className="h-4 w-4" />Spécial
                </span>
              )}
            </span>
            <Pinceau className={`relative -mt-1 ${i === 0 ? 'text-[1.05rem]' : 'px-2.5 text-[0.78rem] sm:text-[0.85rem]'}`}>{p.nom}</Pinceau>
          </button>
        )
      })}
    </div>
  )
}

/* ───────────── Le menu de la semaine ───────────── */

type MenuS = ReturnType<typeof menuSemaine>

function Menu({ r, menu, plats, onAjouter, onToast }: { r: Restaurant; menu: MenuS; plats: Plat[]; onAjouter: (p: Plat) => void; onToast: (t: string) => void }) {
  const articles = usePanier()
  const service = prochainService(r.config)
  const vide = !menu.special && menu.autres.length === 0
  return (
    <section id="menu" className="border-y border-brun/8 bg-creme-2/55 py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="font-display text-[2.35rem] font-black leading-[1.05] tracking-tight text-brun md:text-[3.3rem]">Au menu ce samedi</h2>
            <p className="mt-2 text-[1.08rem] text-brun-2">Pour {dateLongue(service.date)}. Un accompagnement au choix est inclus avec chaque plat.</p>
          </div>
          {menu.accompagnements.length > 0 && (
            <ul className="flex -space-x-3" aria-label="Accompagnements de la semaine">
              {menu.accompagnements.map(a => (
                <li key={a.id}><img src={miniature(a.photo_url) ?? ''} alt={a.nom} title={a.nom} className="h-12 w-12 rounded-full object-cover ring-[3px] ring-creme-2" /></li>
              ))}
            </ul>
          )}
        </div>

        <Recommander plats={plats} onToast={onToast} />

        {vide && (
          <div className="mt-10 rounded-[1.6rem] bg-creme p-10 text-center ring-1 ring-brun/10">
            <p className="font-display text-2xl font-bold text-brun">Le menu de la semaine arrive bientôt.</p>
            <p className="mt-2 text-brun-2">Il est publié chaque semaine ici et sur Facebook.</p>
          </div>
        )}

        {menu.special && <CarteSpecial p={menu.special} qte={quantitePlat(articles, menu.special.id)} onAjouter={onAjouter} />}

        {menu.autres.length > 0 && (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {menu.autres.map(p => <CartePlat key={p.id} p={p} qte={quantitePlat(articles, p.id)} onAjouter={onAjouter} />)}
          </div>
        )}

        {menu.accompagnements.length > 0 && (
          <div className="mt-12 grid gap-6 rounded-[1.6rem] bg-creme p-6 ring-1 ring-brun/10 md:grid-cols-[1fr_auto] md:items-center md:p-8">
            <div>
              <h3 className="font-display text-[1.5rem] font-extrabold text-brun">Accompagnements au choix</h3>
              <p className="mt-1 text-brun-2">Inclus avec chaque plat. Vous le choisissez au moment d'ajouter le plat.</p>
            </div>
            <ul className="flex flex-wrap gap-5">
              {menu.accompagnements.map(a => (
                <li key={a.id} className="flex w-24 flex-col items-center gap-2 text-center">
                  <img src={miniature(a.photo_url) ?? ''} alt="" className="h-20 w-20 rounded-full object-cover shadow-[0_10px_20px_-12px_rgba(71,42,22,.7)] ring-4 ring-creme-2" />
                  <span className="font-cond text-[0.98rem] font-bold uppercase leading-tight tracking-wide text-brun">{a.nom}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {menu.boissons.length > 0 && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {menu.boissons.map(b => <CarteBoisson key={b.id} p={b} qte={articles.find(a => a.cle === cleArticle(b.id, null))?.quantite ?? 0} onToast={onToast} />)}
          </div>
        )}
      </div>
    </section>
  )
}

function Badges({ p }: { p: Plat }) {
  if (!p.badge && !p.incontournable) return null
  return (
    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
      {p.badge && <span className="rounded-full bg-braise px-3 py-1 font-cond text-[0.92rem] font-bold uppercase tracking-wide text-white shadow">{p.badge}</span>}
      {p.incontournable && <span className="rounded-full bg-olive px-3 py-1 font-cond text-[0.92rem] font-bold uppercase tracking-wide text-creme shadow">Tous les week-ends</span>}
    </div>
  )
}

function CarteSpecial({ p, qte, onAjouter }: { p: Plat; qte: number; onAjouter: (p: Plat) => void }) {
  return (
    <article className="mt-10 grid overflow-hidden rounded-[2rem] bg-brun text-creme shadow-[0_30px_60px_-34px_rgba(71,42,22,.9)] md:grid-cols-[1.1fr_1fr]">
      <button type="button" onClick={() => onAjouter(p)} className="group relative block overflow-hidden" aria-label={`Voir ${p.nom}`}>
        <PhotoPlat src={p.photo_url} alt={p.nom} className={`h-full max-h-[30rem] min-h-[17rem] w-full transition duration-700 group-hover:scale-[1.03] ${p.epuise ? 'grayscale' : ''}`} />
        {p.epuise && <Epuise />}
      </button>
      <div className="relative p-7 md:p-11">
        <div className="natte-claire absolute inset-x-0 top-0 h-3 opacity-80" aria-hidden="true" />
        <p className="relative flex items-center gap-2 font-display text-[1.15rem] italic text-sable-clair"><Icone nom="couronne" className="h-5 w-5 text-sable" />Le spécial de la semaine</p>
        <h3 className="relative mt-3 font-display text-[2.5rem] font-black leading-[1.02] md:text-[3.1rem]">{p.nom}</h3>
        {p.badge && <p className="relative mt-3 inline-block rounded-full bg-braise px-3 py-1 font-cond text-[0.95rem] font-bold uppercase tracking-wide">{p.badge}</p>}
        {p.description && <p className="relative mt-4 text-[1.12rem] leading-relaxed text-creme/85">{p.description}</p>}
        {p.histoire && <p className="relative mt-2 font-display italic text-creme/60">{p.histoire}</p>}
        {p.origine && <p className="relative mt-4 flex items-center gap-2 text-creme/70"><Icone nom="pin" className="h-5 w-5" />{p.origine}</p>}
        <div className="relative mt-8 flex flex-wrap items-center gap-5">
          <Pastille prix={p.prix} taille="lg" />
          <button type="button" onClick={() => onAjouter(p)} disabled={p.epuise}
            className="rounded-2xl bg-sable px-7 py-4 text-[1.05rem] font-semibold text-brun shadow-[0_14px_28px_-16px_rgba(0,0,0,.7)] transition hover:bg-sable-clair disabled:opacity-50">
            {p.epuise ? 'Épuisé cette semaine' : qte > 0 ? `Ajouter encore (${qte} dans ma commande)` : 'Ajouter à ma commande'}
          </button>
        </div>
      </div>
    </article>
  )
}

function Epuise() {
  return (
    <span className="absolute inset-0 grid place-items-center bg-brun/35">
      <span className="-rotate-6 rounded-xl bg-creme px-4 py-2 font-cond text-xl font-extrabold uppercase tracking-wide text-braise shadow-xl">Épuisé cette semaine</span>
    </span>
  )
}

function CartePlat({ p, qte, onAjouter }: { p: Plat; qte: number; onAjouter: (p: Plat) => void }) {
  return (
    <article className="group relative flex flex-col rounded-[1.6rem] bg-[#fffdf6] shadow-[0_22px_44px_-32px_rgba(71,42,22,.75)] ring-1 ring-brun/8">
      <div className="relative">
        <button type="button" onClick={() => onAjouter(p)} aria-label={`Voir ${p.nom}`} className="block w-full overflow-hidden rounded-t-[1.6rem]">
          <PhotoPlat src={p.photo_url} alt={p.nom} className={`aspect-[4/3] w-full transition duration-700 group-hover:scale-[1.04] ${p.epuise ? 'grayscale' : ''}`} />
          {p.epuise && <Epuise />}
        </button>
        <Badges p={p} />
        <Pastille prix={p.prix} className="absolute -bottom-6 right-4" />
      </div>
      <div className="flex flex-1 flex-col p-5 pt-5">
        <h3 className="pr-16 font-display text-[1.45rem] font-extrabold leading-tight text-brun">{p.nom}</h3>
        {p.description && <p className="mt-2 text-[0.99rem] leading-relaxed text-brun-2">{p.description}</p>}
        {p.origine && <p className="mt-3 flex items-center gap-1.5 text-[0.9rem] text-brun-3"><Icone nom="pin" className="h-4 w-4" />{p.origine}</p>}
        <div className="mt-auto pt-5">
          {p.epuise ? (
            <p className="rounded-2xl bg-creme-2 py-3.5 text-center font-semibold text-brun-3">Revient bientôt</p>
          ) : qte > 0 ? (
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 font-semibold text-olive"><Icone nom="check" className="h-5 w-5" />{qte} dans ma commande</span>
              <button type="button" onClick={() => onAjouter(p)} className="rounded-full bg-brun px-4 py-2.5 text-[0.93rem] font-semibold text-creme transition hover:bg-terre">Ajouter encore</button>
            </div>
          ) : (
            <button type="button" onClick={() => onAjouter(p)} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brun py-3.5 font-semibold text-creme transition hover:bg-terre">
              <Icone nom="plus" className="h-5 w-5" />Ajouter
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

function CarteBoisson({ p, qte, onToast }: { p: Plat; qte: number; onToast: (t: string) => void }) {
  const cle = cleArticle(p.id, null)
  return (
    <div className="flex items-center gap-4 rounded-[1.4rem] bg-[#fffdf6] p-3 pr-4 ring-1 ring-brun/8">
      <PhotoPlat src={p.photo_url} alt={p.nom} className="h-20 w-24 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <p className="font-display text-[1.15rem] font-extrabold text-brun">{p.nom}</p>
        {p.description && <p className="text-[0.92rem] leading-snug text-brun-2">{p.description}</p>}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2">
        <span className="font-cond text-[1.35rem] font-extrabold text-terre">{euros(p.prix)}</span>
        {p.epuise ? <span className="text-sm font-semibold text-brun-3">Épuisé</span>
          : qte > 0
            ? <Stepper petit valeur={qte} label={p.nom} onMoins={() => panier.changer(cle, -1)} onPlus={() => panier.changer(cle, 1)} />
            : <button type="button" onClick={() => { panier.ajouter(p.id, null, 1); onToast(`${p.nom} ajouté à votre commande`) }}
                className="flex items-center gap-1.5 rounded-full bg-brun px-4 py-2 text-[0.93rem] font-semibold text-creme transition hover:bg-terre">
                <Icone nom="plus" className="h-4 w-4" />Ajouter
              </button>}
      </div>
    </div>
  )
}

/** « Comme la dernière fois ? » pour les clients fidèles du samedi */
function Recommander({ plats, onToast }: { plats: Plat[]; onToast: (t: string) => void }) {
  const articles = usePanier()
  const histo = useMemo(() => lireHistorique(), [])
  if (!histo || articles.length > 0) return null
  const dispo = new Map(plats.filter(p => p.actif && p.du_jour && !p.epuise).map(p => [p.id, p]))
  const accDispo = new Set(plats.filter(p => p.categorie === 'Accompagnements' && p.du_jour && !p.epuise).map(p => p.nom))
  const lignes = histo.lignes.filter(l => dispo.has(l.plat_id) && (!dispo.get(l.plat_id)!.avec_accompagnement || (l.accompagnement && accDispo.has(l.accompagnement))))
  if (lignes.length === 0) return null
  return (
    <div className="mt-8 flex flex-col gap-4 rounded-[1.6rem] bg-olive p-5 text-creme sm:flex-row sm:items-center md:p-6">
      <div className="min-w-0 flex-1">
        <p className="font-display text-[1.2rem] font-bold">Comme la dernière fois ?</p>
        <p className="mt-1 text-creme/80">{lignes.map(l => `${l.quantite} × ${l.nom}${l.accompagnement ? ` (${l.accompagnement.toLowerCase()})` : ''}`).join(', ')}</p>
      </div>
      <button type="button" onClick={() => { lignes.forEach(l => panier.ajouter(l.plat_id, l.accompagnement, l.quantite)); onToast('Votre commande habituelle est prête') }}
        className="shrink-0 rounded-2xl bg-creme px-5 py-3.5 font-semibold text-olive-fonce transition hover:bg-white">
        Reprendre ces plats
      </button>
    </div>
  )
}
