import { useState } from 'react'
import { ajouterReclame, empreinte, lireReclames } from '../lib/client'
import { dateLongue, duree, euros, heureFr, JOURS, lienTel } from '../lib/format'
import { lien } from '../lib/route'
import { fuseau, positionSemaine, prochainService, useMaintenant } from '../lib/semaine'
import { supabase } from '../lib/supabase'
import type { Plat, Restaurant } from '../lib/types'
import { lienWhatsApp, messageAbonnement, messageQuestion, villeRetrait } from '../lib/whatsapp'
import { Icone, IconeFacebook, IconeInstagram, IconeWhatsApp, Logo, PhotoPlat, type NomIcone } from './ui'

const titre2 = 'font-display text-[2.2rem] font-black leading-[1.06] tracking-tight md:text-[3rem]'

/* ───────────── Comment commander (4 étapes + la semaine) ───────────── */

export function CommentCommander({ r }: { r: Restaurant }) {
  const cfg = r.config
  const jl = cfg.jour_limite ?? 5
  const js = cfg.jour_service ?? 6
  const hl = cfg.heure_limite || '12:00'
  const rd = cfg.retrait_des || '13:00'
  const etapes: { t: string; d: string; i: NomIcone }[] = [
    { t: 'Choisissez vos plats', d: 'Le menu change chaque semaine. Composez votre commande ici, accompagnements compris.', i: 'cuillere' },
    { t: 'Envoyez-la sur WhatsApp', d: `Votre message est déjà rédigé, il ne reste qu'à l'envoyer. Commandes jusqu'au ${JOURS[jl]} ${heureFr(hl)}.`, i: 'panier' },
    r.acompte_pourcent > 0
      ? { t: 'Validez avec l\'acompte', d: `Saveurs Nomades vous confirme la commande. Un acompte de ${r.acompte_pourcent} % la valide, le reste se règle au retrait ou à la livraison.`, i: 'check' }
      : { t: 'Recevez la confirmation', d: 'Saveurs Nomades vous confirme la commande sur WhatsApp.', i: 'check' },
    { t: `Le ${JOURS[js]}, régalez-vous`, d: `Retrait à ${villeRetrait(cfg)} dès ${heureFr(rd)} sur le créneau choisi, ou livraison chez vous.`, i: 'sac' },
  ]
  return (
    <section id="commander" className="py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-5">
        <h2 className={`${titre2} max-w-2xl text-brun`}>Comment commander</h2>
        <p className="mt-3 max-w-xl text-[1.08rem] text-brun-2">Une minute pour commander, et votre samedi est réglé.</p>
        <ol className="mt-10 grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {etapes.map((e, i) => (
            <li key={e.t} className="relative flex gap-4 rounded-[1.6rem] bg-[#fffdf6] p-5 ring-1 ring-brun/8 lg:block lg:p-6">
              <div className="flex shrink-0 items-center justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-terre font-cond text-2xl font-extrabold text-white lg:h-12 lg:w-12">{i + 1}</span>
                <Icone nom={e.i} className="hidden h-6 w-6 text-brun-3 lg:block" />
              </div>
              <div>
                <h3 className="font-display text-[1.2rem] font-extrabold leading-snug text-brun lg:mt-5 lg:text-[1.25rem]">{e.t}</h3>
                <p className="mt-1.5 leading-relaxed text-brun-2 lg:mt-2">{e.d}</p>
              </div>
            </li>
          ))}
        </ol>
        <LaSemaine r={r} />
      </div>
    </section>
  )
}

const MIN_SEMAINE = 7 * 1440
const JOURS_COURTS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.']

/** Frise de la semaine : où en est-on par rapport à la date limite ? */
function LaSemaine({ r }: { r: Restaurant }) {
  const cfg = r.config
  const tz = fuseau(cfg)
  const maintenant = useMaintenant(60_000)
  const service = prochainService(cfg, maintenant)
  const idx = (j: number) => (j + 6) % 7
  const [hlH, hlM] = (cfg.heure_limite || '12:00').split(':').map(Number)
  const [rdH, rdM] = (cfg.retrait_des || '13:00').split(':').map(Number)
  const finCommandes = (idx(cfg.jour_limite ?? 5) * 1440 + hlH * 60 + hlM) / MIN_SEMAINE
  const debutService = (idx(cfg.jour_service ?? 6) * 1440 + rdH * 60 + rdM) / MIN_SEMAINE
  const finService = (idx(cfg.jour_service ?? 6) + 1) * 1440 / MIN_SEMAINE
  const ici = positionSemaine(maintenant, tz)
  const avantLimite = ici < finCommandes
  const restant = service.limite.getTime() - maintenant.getTime()
  const pct = (v: number) => `${(v * 100).toFixed(2)}%`
  const debutCommandes = 0
  return (
    <div className="mt-8 rounded-[1.6rem] bg-brun p-6 text-creme md:p-8">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <p className="font-display text-[1.25rem] font-bold">La semaine de Saveurs Nomades</p>
        <p className="text-creme/75">
          {avantLimite
            ? <>Il vous reste <strong className="font-cond text-[1.2rem] font-extrabold text-sable-clair">{duree(restant)}</strong> pour commander.</>
            : <>Vous pouvez déjà commander pour {dateLongue(service.date)}.</>}
        </p>
      </div>
      <div className="relative mt-10 pb-2">
        {/* Repère « vous êtes ici » */}
        <div className="absolute -top-8 z-10 -translate-x-1/2" style={{ left: pct(ici) }}>
          <span className="block whitespace-nowrap rounded-full bg-sable px-2.5 py-0.5 font-cond text-[0.9rem] font-extrabold uppercase tracking-wide text-brun">Vous êtes ici</span>
          <span className="mx-auto block h-0 w-0 border-x-[6px] border-t-[7px] border-x-transparent border-t-sable" />
        </div>
        <div className="relative h-4 overflow-hidden rounded-full bg-creme/10">
          <span className="absolute inset-y-0 rounded-full bg-olive" style={{ left: pct(debutCommandes), width: pct(finCommandes - debutCommandes) }} />
          <span className="absolute inset-y-0 rounded-full bg-braise" style={{ left: pct(debutService), width: pct(finService - debutService) }} />
          <span className="absolute inset-y-0 w-[3px] -translate-x-1/2 bg-sable" style={{ left: pct(ici) }} />
        </div>
        <div className="mt-2 grid grid-cols-7 text-center text-[0.85rem] text-creme/60">
          {JOURS_COURTS.map(j => <span key={j}>{j}</span>)}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[0.93rem] text-creme/80">
        <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-olive" />Commandes jusqu'au {JOURS[cfg.jour_limite ?? 5]} {heureFr(cfg.heure_limite || '12:00')}</span>
        <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-braise" />Retrait et livraison le {JOURS[cfg.jour_service ?? 6]} dès {heureFr(cfg.retrait_des || '13:00')}</span>
      </div>
    </div>
  )
}

/* ───────────── Retrait et livraison ───────────── */

export function RetraitLivraison({ r }: { r: Restaurant }) {
  const cfg = r.config
  const zones = cfg.zones ?? []
  const chiffrees = zones.filter(z => z.frais !== null && !z.note)
  const aConfirmer = zones.filter(z => z.frais === null && !z.note)
  const speciales = zones.filter(z => z.note)
  const minFrais = Math.min(...zones.filter(z => z.frais !== null).map(z => z.frais as number))
  return (
    <section id="livraison" className="border-t border-brun/8 bg-creme-2/55 py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-5">
        <h2 className={`${titre2} text-brun`}>Retrait ou livraison, le samedi</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <div className="flex flex-col rounded-[1.6rem] bg-[#fffdf6] p-7 ring-1 ring-brun/8 md:p-8">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-olive text-creme"><Icone nom="sac" className="h-7 w-7" /></span>
            <h3 className="mt-5 font-display text-[1.6rem] font-extrabold text-brun">Retrait à {villeRetrait(cfg)}</h3>
            <p className="mt-2 text-brun-2">Le {JOURS[cfg.jour_service ?? 6]} à partir de {heureFr(cfg.retrait_des || '13:00')}, sur le créneau que vous choisissez en commandant. Gratuit.</p>
            {cfg.adresse_retrait && <p className="mt-4 flex items-start gap-2 font-semibold text-brun"><Icone nom="pin" className="mt-0.5 h-5 w-5 shrink-0 text-terre" />{cfg.adresse_retrait}</p>}
            {r.maps_url && (
              <a href={r.maps_url} target="_blank" rel="noreferrer" className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-brun px-5 py-3 font-semibold text-creme transition hover:bg-terre">
                <Icone nom="carte" className="h-5 w-5" />Voir sur la carte
              </a>
            )}
          </div>
          <div className="flex flex-col rounded-[1.6rem] bg-[#fffdf6] p-7 ring-1 ring-brun/8 md:p-8">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-braise text-white"><Icone nom="scooter" className="h-7 w-7" /></span>
            <h3 className="mt-5 font-display text-[1.6rem] font-extrabold text-brun">Livraison{Number.isFinite(minFrais) ? ` dès ${euros(minFrais)}` : ''}</h3>
            <p className="mt-2 text-brun-2">À {villeRetrait(cfg)} et dans les villes alentour. Vous choisissez votre ville au moment de commander.</p>
            <ul className="mt-5 space-y-2.5">
              {chiffrees.map(z => (
                <li key={z.nom} className="flex items-baseline justify-between gap-4 border-b border-dashed border-brun/15 pb-2.5">
                  <span className="font-semibold text-brun">{z.nom}</span>
                  <span className="font-cond text-[1.25rem] font-extrabold text-terre">{euros(z.frais as number)}</span>
                </li>
              ))}
            </ul>
            {aConfirmer.length > 0 && (
              <>
                <p className="mt-5 text-[0.95rem] text-brun-2">Tarif confirmé sur WhatsApp selon la distance :</p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {aConfirmer.map(z => <li key={z.nom} className="rounded-full bg-creme-2 px-3 py-1.5 text-[0.9rem] text-brun ring-1 ring-brun/10">{z.nom}</li>)}
                </ul>
              </>
            )}
            {speciales.map(z => (
              <p key={z.nom} className="mt-4 rounded-2xl bg-paille/60 px-4 py-3 text-[0.95rem] text-brun"><strong className="font-semibold">{z.nom} :</strong> {z.note?.toLowerCase()}.</p>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ───────────── Fait maison ───────────── */

const VRAIES = [
  { src: '/photos/vraie-ndole-bols.webp', alt: 'Bols de ndolé prêts à partir' },
  { src: '/photos/vraie-beignets-bols.webp', alt: 'Beignets, haricots et plats emballés' },
  { src: '/photos/vraie-batons-eru.webp', alt: 'Bâtons de manioc et eru' },
  { src: '/photos/vraie-grillades.webp', alt: 'Plateaux de grillades et de plantains' },
  { src: '/photos/vraie-commandes.webp', alt: 'Commandes étiquetées Saveurs Nomades' },
  { src: '/photos/vraie-assiette.webp', alt: 'Une assiette de viande, plantain et oignons' },
]

const PROMESSES: { t: string; i: NomIcone }[] = [
  { t: 'Recettes authentiques', i: 'marmite' },
  { t: 'Produits frais et de qualité', i: 'feuille' },
  { t: 'Cuisson au feu de bois', i: 'feu' },
  { t: 'Commande facile, 100 % en ligne', i: 'panier' },
]

export function FaitMaison() {
  return (
    <section className="relative overflow-hidden bg-brun py-16 text-creme md:py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 md:grid-cols-[1fr_1.15fr]">
        <div>
          <h2 className={titre2}>Fait maison, emballé avec amour</h2>
          <p className="mt-5 max-w-lg text-[1.1rem] leading-relaxed text-creme/80">
            Chaque commande est préparée avec soin, jusque dans les petits détails : des plats généreux, des recettes de chez nous,
            et une étiquette Saveurs Nomades sur chaque barquette.
          </p>
          <p className="mt-5 max-w-lg text-[1.05rem] text-creme/70">
            Merci aux <strong className="font-cond text-[1.3rem] font-extrabold text-sable-clair">11 000</strong> abonnés de la page Facebook,
            et pour le <strong className="font-cond text-[1.3rem] font-extrabold text-sable-clair">million de vues</strong> sur une seule de nos vidéos.
          </p>
          <ul className="mt-8 grid grid-cols-2 gap-3">
            {PROMESSES.map(p => (
              <li key={p.t} className="flex items-center gap-3 rounded-2xl bg-creme/[0.07] p-3.5 text-[0.98rem] ring-1 ring-creme/10">
                <Icone nom={p.i} className="h-6 w-6 shrink-0 text-sable" />{p.t}
              </li>
            ))}
          </ul>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {VRAIES.map((v, i) => (
            <img key={v.src} src={v.src} alt={v.alt} loading="lazy" decoding="async"
              className={`aspect-[3/4] w-full rounded-2xl object-cover shadow-[0_20px_40px_-24px_rgba(0,0,0,.9)] ${i % 3 === 1 ? 'translate-y-6' : ''}`} />
          ))}
        </div>
      </div>
    </section>
  )
}

/* ───────────── Les autres recettes : « Je le réclame » ───────────── */

export function Envies({ plats, onToast }: { plats: Plat[]; onToast: (t: string) => void }) {
  const [reclames, setReclames] = useState<string[]>(() => lireReclames())
  if (plats.length === 0) return null
  async function reclamer(p: Plat) {
    if (reclames.includes(p.id)) return
    setReclames(r => [...r, p.id])
    ajouterReclame(p.id)
    onToast(`Merci ! Votre envie de ${p.nom} est transmise`)
    await supabase.rpc('resto_reclamer_plat', { p_plat: p.id, p_empreinte: empreinte() })
  }
  return (
    <section id="envies" className="py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-5">
        <div className="max-w-2xl">
          <h2 className={`${titre2} text-brun`}>Les autres recettes de la maison</h2>
          <p className="mt-3 text-[1.08rem] text-brun-2">Elles reviennent au fil des samedis. Dites-nous lesquelles vous voulez revoir : vos envies aident à composer les prochains menus.</p>
        </div>
        <ul className="no-scrollbar -mx-5 mt-9 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-3 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0">
          {plats.map(p => {
            const fait = reclames.includes(p.id)
            return (
              <li key={p.id} className="flex w-[14rem] shrink-0 snap-start flex-col rounded-[1.4rem] bg-[#fffdf6] p-3 ring-1 ring-brun/8 lg:w-auto">
                <PhotoPlat src={p.photo_url} alt={p.nom} className="aspect-[5/4] w-full rounded-2xl" />
                <p className="mt-3 px-1 font-display text-[1.1rem] font-extrabold leading-snug text-brun">{p.nom}</p>
                {p.origine && <p className="mt-0.5 flex items-center gap-1 px-1 text-[0.86rem] text-brun-3"><Icone nom="pin" className="h-3.5 w-3.5" />{p.origine}</p>}
                <button type="button" onClick={() => reclamer(p)} aria-pressed={fait}
                  className={`mt-auto flex items-center justify-center gap-2 rounded-xl py-3 text-[0.95rem] font-semibold transition ${fait ? 'mt-4 bg-olive text-creme' : 'mt-4 bg-creme-2 text-brun ring-1 ring-brun/10 hover:bg-paille'}`}>
                  <Icone nom={fait ? 'coeur-plein' : 'coeur'} className={`h-5 w-5 ${fait ? 'text-sable-clair' : 'text-braise'}`} />
                  {fait ? 'Envie envoyée' : 'Je le réclame'}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

/* ───────────── Questions fréquentes + menu chaque semaine ───────────── */

export function Questions({ r }: { r: Restaurant }) {
  const cfg = r.config
  const jl = cfg.jour_limite ?? 5
  const js = cfg.jour_service ?? 6
  const zones = cfg.zones ?? []
  const min = Math.min(...zones.filter(z => z.frais !== null).map(z => z.frais as number))
  const paris = zones.find(z => z.note)
  const faq: [string, string][] = [
    ['Jusqu\'à quand puis-je commander ?', `Jusqu'au ${JOURS[jl]} ${heureFr(cfg.heure_limite || '12:00')} pour le ${JOURS[js]}. Passé ce délai, votre commande est enregistrée pour le ${JOURS[js]} suivant.`],
    ['Où et quand récupérer ma commande ?', `Le ${JOURS[js]} à partir de ${heureFr(cfg.retrait_des || '13:00')}${cfg.adresse_retrait ? `, ${cfg.adresse_retrait}` : ''}, sur le créneau choisi. Les détails vous sont confirmés sur WhatsApp.`],
    ['Livrez-vous chez moi ?', `Oui, à ${villeRetrait(cfg)} et dans les villes alentour${Number.isFinite(min) ? `, à partir de ${euros(min)}` : ''}. Le tarif dépend de votre ville et vous est confirmé sur WhatsApp.${paris ? ` ${paris.nom} : ${paris.note?.toLowerCase()}.` : ''}`],
    ['L\'accompagnement est-il compris ?', 'Oui. Chaque plat est servi avec l\'accompagnement de votre choix parmi ceux de la semaine.'],
    ['Comment se passe le paiement ?', r.acompte_pourcent > 0
      ? `Rien n'est payé sur le site. Après votre message, Saveurs Nomades vous confirme la commande sur WhatsApp et vous indique comment régler l'acompte de ${r.acompte_pourcent} %. Le reste se règle au retrait ou à la livraison.`
      : 'Rien n\'est payé sur le site : tout se règle au retrait ou à la livraison.'],
    ['Piment, allergie, code d\'entrée…', 'Indiquez-le dans la note de votre commande : elle arrive avec votre message WhatsApp.'],
    ['Je n\'ai pas pu commander à temps', 'Écrivez-nous quand même sur WhatsApp : nous vous dirons s\'il reste des parts.'],
  ]
  return (
    <section id="questions" className="border-t border-brun/8 bg-creme-2/55 py-16 md:py-24">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 md:grid-cols-[1fr_1.25fr]">
        <div>
          <h2 className={`${titre2} text-brun`}>Vos questions</h2>
          <p className="mt-3 text-[1.08rem] text-brun-2">Une autre question ? La réponse arrive vite sur WhatsApp.</p>
          <a href={lienWhatsApp(r.whatsapp, messageQuestion(r))} target="_blank" rel="noreferrer"
            className="mt-6 inline-flex items-center gap-2.5 rounded-2xl bg-wa px-6 py-4 font-semibold text-brun shadow-[0_14px_28px_-16px_rgba(37,211,102,.9)] transition hover:brightness-105">
            <IconeWhatsApp className="h-5 w-5" />Écrire sur WhatsApp
          </a>
          <div className="mt-10 rounded-[1.6rem] bg-olive p-6 text-creme md:p-7">
            <p className="font-display text-[1.3rem] font-bold leading-snug">Le menu du samedi, chaque semaine sur votre téléphone</p>
            <p className="mt-2 text-creme/80">Recevez le menu dès sa sortie, pour ne plus rater les grillades.</p>
            <a href={lienWhatsApp(r.whatsapp, messageAbonnement(r))} target="_blank" rel="noreferrer"
              className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-creme px-5 py-3.5 font-semibold text-olive-fonce transition hover:bg-white">
              <Icone nom="cloche" className="h-5 w-5" />Recevoir le menu sur WhatsApp
            </a>
          </div>
        </div>
        <div className="divide-y divide-brun/10 rounded-[1.6rem] bg-[#fffdf6] px-6 ring-1 ring-brun/8">
          {faq.map(([q, a]) => (
            <details key={q} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-display text-[1.08rem] font-bold text-brun [&::-webkit-details-marker]:hidden">
                {q}
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-creme-2 text-terre transition group-open:rotate-45"><Icone nom="plus" className="h-4 w-4" /></span>
              </summary>
              <p className="pb-5 pr-10 leading-relaxed text-brun-2">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ───────────── Pied de page ───────────── */

export function Pied({ r }: { r: Restaurant }) {
  const cfg = r.config
  return (
    <footer className="bg-brun text-creme/75">
      <div className="natte h-3 opacity-90" aria-hidden="true" />
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <Logo clair />
          <p className="mt-5 max-w-xs leading-relaxed">{r.description}</p>
        </div>
        <div className="space-y-3">
          <p className="font-semibold text-creme">Nous trouver</p>
          {cfg.adresse_retrait && <p className="flex items-start gap-2"><Icone nom="pin" className="mt-0.5 h-5 w-5 shrink-0 text-sable" />{cfg.adresse_retrait}</p>}
          {r.telephone && <a href={lienTel(r.telephone)} className="flex items-center gap-2 hover:text-creme"><Icone nom="tel" className="h-5 w-5 text-sable" />{r.telephone}</a>}
          <p className="flex items-center gap-2"><Icone nom="horloge" className="h-5 w-5 text-sable" />Retrait le {JOURS[cfg.jour_service ?? 6]} dès {heureFr(cfg.retrait_des || '13:00')}</p>
        </div>
        <div className="space-y-3">
          <p className="font-semibold text-creme">Commander</p>
          <a href={lienWhatsApp(r.whatsapp, messageQuestion(r))} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-creme"><IconeWhatsApp className="h-5 w-5 text-wa" />WhatsApp</a>
          {cfg.facebook && <a href={cfg.facebook} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-creme"><IconeFacebook className="h-5 w-5 text-sable" />Facebook</a>}
          {cfg.instagram && <a href={cfg.instagram} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-creme"><IconeInstagram className="h-5 w-5 text-sable" />Instagram</a>}
          <a {...lien('/admin')} className="flex items-center gap-2 text-creme/45 hover:text-creme"><Icone nom="reglages" className="h-5 w-5" />Espace gérante</a>
        </div>
      </div>
      <div className="border-t border-creme/10 px-5 py-5 text-center text-[0.88rem] text-creme/45">
        © {new Date().getFullYear()} {r.nom}. Site conçu par Rostand NGAGOUM.
      </div>
    </footer>
  )
}
