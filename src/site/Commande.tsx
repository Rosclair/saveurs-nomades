import { useMemo, useState } from 'react'
import { ecrireClient, ecrireDerniere, lireClient } from '../lib/client'
import { useDonnees } from '../lib/donnees'
import { dateLongue, duree, euros, heureFr, JOURS, pl } from '../lib/format'
import { lignesPanier, menuSemaine } from '../lib/menu'
import { panier, usePanier } from '../lib/panier'
import { lien, naviguer } from '../lib/route'
import { prochainService, useMaintenant } from '../lib/semaine'
import { RESTAURANT_SLUG, supabase } from '../lib/supabase'
import type { CommandeEnregistree } from '../lib/types'
import { lienWhatsApp, messageCommande, villeRetrait } from '../lib/whatsapp'
import { Chargement } from './Commun'
import { champ, Icone, IconeWhatsApp, Logo, miniature, PhotoPlat, Stepper } from './ui'

const ERREURS: Record<string, string> = {
  COMMANDES_FERMEES: 'Les commandes sont fermées pour le moment. Écrivez-nous sur WhatsApp.',
  NOM_INVALIDE: 'Indiquez votre nom.',
  TELEPHONE_INVALIDE: 'Indiquez un numéro de téléphone valide.',
  ZONE_INVALIDE: 'Choisissez votre ville de livraison.',
  ADRESSE_INVALIDE: 'Indiquez votre adresse de livraison.',
  CRENEAU_INVALIDE: 'Choisissez un créneau.',
  PANIER_VIDE: 'Votre commande est vide.',
  PLAT_INDISPONIBLE: 'Un plat n\'est plus disponible : le menu vient de changer. Rechargez la page et vérifiez votre commande.',
  ACCOMPAGNEMENT_INVALIDE: 'Un accompagnement n\'est plus proposé cette semaine. Changez-le puis réessayez.',
  TROP_DE_DEMANDES: 'Vous avez déjà envoyé plusieurs commandes. Patientez quelques minutes avant de recommencer.',
}

type Mode = 'retrait' | 'livraison'

export default function Commande() {
  const { donnees, erreur } = useDonnees()
  const articles = usePanier()
  const maintenant = useMaintenant(30_000)
  const memo = useMemo(() => lireClient(), [])
  const [mode, setMode] = useState<Mode>(memo.mode ?? 'retrait')
  const [zone, setZone] = useState(memo.zone ?? '')
  const [adresse, setAdresse] = useState(memo.adresse ?? '')
  const [creneau, setCreneau] = useState('')
  const [nom, setNom] = useState(memo.nom ?? '')
  const [tel, setTel] = useState(memo.telephone ?? '')
  const [note, setNote] = useState('')
  const [fautes, setFautes] = useState<Record<string, string>>({})
  const [envoi, setEnvoi] = useState(false)
  const [erreurEnvoi, setErreurEnvoi] = useState<string | null>(null)

  if (!donnees) return <Chargement erreur={erreur} />
  const { restaurant: r, plats } = donnees
  const cfg = r.config
  const menu = menuSemaine(plats)
  const { valides, retires, nb, sousTotal } = lignesPanier(articles, plats)
  const service = prochainService(cfg, maintenant)
  const ouvert = cfg.commandes_ouvertes !== false
  const zones = cfg.zones ?? []
  const zoneObj = zones.find(z => z.nom === zone)
  const fraisConnus = mode === 'retrait' ? 0 : zoneObj ? zoneObj.frais : undefined
  const total = sousTotal + (typeof fraisConnus === 'number' ? fraisConnus : 0)
  const acompte = Math.ceil(total * (r.acompte_pourcent || 0) / 100)
  const creneaux = (mode === 'retrait' ? cfg.creneaux_retrait : cfg.creneaux_livraison) ?? []
  const boissonsAProposer = menu.boissons.filter(b => !b.epuise && !articles.some(a => a.platId === b.id))
  const limiteTexte = `${JOURS[cfg.jour_limite ?? 5]} ${heureFr(cfg.heure_limite || '12:00')}`
  const demo = cfg.demo?.actif
  const nbBoissons = valides.filter(l => l.plat.categorie === 'Boissons' || l.plat.categorie === 'Desserts').reduce((n, l) => n + l.quantite, 0)
  const nbPlats = nb - nbBoissons

  function verifier() {
    const f: Record<string, string> = {}
    if (nb === 0) f.panier = ERREURS.PANIER_VIDE
    if (mode === 'livraison' && !zoneObj) f.zone = ERREURS.ZONE_INVALIDE
    if (mode === 'livraison' && adresse.trim().length < 5) f.adresse = ERREURS.ADRESSE_INVALIDE
    if (creneaux.length > 0 && !creneau) f.creneau = ERREURS.CRENEAU_INVALIDE
    if (nom.trim().length < 2) f.nom = ERREURS.NOM_INVALIDE
    if (tel.replace(/\D/g, '').length < 9) f.tel = ERREURS.TELEPHONE_INVALIDE
    setFautes(f)
    const premiere = Object.keys(f)[0]
    if (premiere) document.getElementById(`champ-${premiere}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return !premiere
  }

  async function envoyer(e: React.FormEvent) {
    e.preventDefault()
    setErreurEnvoi(null)
    if (envoi || !verifier()) return
    setEnvoi(true)
    const { data, error } = await supabase.rpc('resto_passer_commande', {
      p_slug: RESTAURANT_SLUG,
      p_nom: nom.trim(),
      p_telephone: tel.trim(),
      p_mode: mode,
      p_zone: mode === 'livraison' ? zone : null,
      p_adresse: mode === 'livraison' ? adresse.trim() : null,
      p_creneau: creneau || null,
      p_lignes: valides.map(l => ({ plat_id: l.platId, quantite: l.quantite, accompagnement: l.accompagnement })),
      p_note: note.trim() || null,
    })
    if (error || !data) {
      setEnvoi(false)
      const code = Object.keys(ERREURS).find(k => error?.message?.includes(k))
      setErreurEnvoi(code ? ERREURS[code] : 'L\'envoi n\'a pas abouti. Vérifiez votre connexion puis réessayez.')
      return
    }
    const res = data as CommandeEnregistree
    const message = messageCommande(r, res, { nom, telephone: tel, mode, zone, adresse, creneau, note })
    const url = lienWhatsApp(r.whatsapp, message)
    ecrireClient({ nom: nom.trim(), telephone: tel.trim(), mode, zone, adresse: adresse.trim() })
    ecrireDerniere({ ...res, nom: nom.trim(), mode, zone: mode === 'livraison' ? zone : null, adresse: mode === 'livraison' ? adresse.trim() : null, creneau: creneau || null, url })
    panier.vider()
    naviguer('/merci', { remplacer: true })
    window.location.href = url
  }

  const etiquette = 'mb-2 block font-semibold text-brun'
  const faute = (k: string) => fautes[k] && <p role="alert" className="mt-2 text-[0.93rem] font-medium text-braise">{fautes[k]}</p>

  return (
    <div className="min-h-dvh pb-36 lg:pb-16">
      <header className="sticky top-0 z-30 border-b border-brun/10 bg-creme/92 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <a {...lien('/', 'menu')} className="flex items-center gap-2 rounded-full py-2 pr-3 font-semibold text-brun-2 hover:text-terre">
            <Icone nom="retour" className="h-5 w-5" />Le menu
          </a>
          <a {...lien('/')} aria-label="Accueil"><Logo petit /></a>
        </div>
      </header>

      <form onSubmit={envoyer} noValidate className="mx-auto max-w-6xl px-5 pt-8 lg:grid lg:grid-cols-[1.4fr_1fr] lg:gap-10">
        <div className="min-w-0">
          <h1 className="font-display text-[2.3rem] font-black leading-tight tracking-tight text-brun md:text-[2.9rem]">Ma commande</h1>
          <p className="mt-2 text-[1.05rem] text-brun-2">
            Pour <strong className="font-semibold text-brun">{dateLongue(service.date)}</strong>. Commandes jusqu'à {limiteTexte}
            <span className="text-brun-3"> (encore {duree(service.limite.getTime() - maintenant.getTime())})</span>.
          </p>

          {!ouvert && <p className="mt-5 rounded-2xl bg-braise/10 p-4 font-medium text-braise">Les commandes sont fermées cette semaine. Écrivez-nous sur WhatsApp pour être prévenu du prochain menu.</p>}
          {retires.length > 0 && (
            <div className="mt-5 flex items-start gap-3 rounded-2xl bg-paille/70 p-4 text-brun">
              <Icone nom="feu" className="mt-0.5 h-5 w-5 shrink-0 text-braise" />
              <p>Le menu a changé : {pl(retires.length, 'article n\'est plus proposé', 'articles ne sont plus proposés')} cette semaine. <button type="button" onClick={() => retires.forEach(a => panier.retirer(a.cle))} className="font-semibold underline underline-offset-4">Les retirer</button></p>
            </div>
          )}

          {/* 1. Les plats */}
          <section id="champ-panier" className="mt-8 rounded-[1.6rem] bg-[#fffdf6] p-5 ring-1 ring-brun/8 md:p-7">
            <h2 className="font-display text-[1.4rem] font-extrabold text-brun">1. Vos plats</h2>
            {nb === 0 ? (
              <div className="py-8 text-center">
                <p className="text-brun-2">Votre commande est vide pour l'instant.</p>
                <a {...lien('/', 'menu')} className="mt-4 inline-flex items-center gap-2 rounded-full bg-brun px-5 py-3 font-semibold text-creme">Voir le menu du samedi</a>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-brun/10">
                {valides.map(l => (
                  <li key={l.cle} className="flex gap-4 py-4">
                    <PhotoPlat src={miniature(l.plat.photo_url)} alt="" className="h-16 w-16 shrink-0 rounded-2xl" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-display text-[1.1rem] font-extrabold leading-snug text-brun">{l.plat.nom}</p>
                        <p className="shrink-0 font-cond text-[1.25rem] font-extrabold text-terre tabular">{euros(l.total)}</p>
                      </div>
                      {l.plat.avec_accompagnement && menu.accompagnements.length > 0 && (
                        <label className="mt-1.5 flex items-center gap-2 text-[0.93rem] text-brun-2">
                          <span className="sr-only">Accompagnement de {l.plat.nom}</span>
                          <span aria-hidden="true">Avec</span>
                          <select value={l.accompagnement ?? ''} onChange={e => panier.changerAccompagnement(l.cle, e.target.value)}
                            className="rounded-lg border-0 bg-creme-2 py-1 pl-2 pr-7 text-[0.93rem] font-semibold text-brun ring-1 ring-brun/10 focus:ring-2 focus:ring-sable">
                            {menu.accompagnements.map(a => <option key={a.id} value={a.nom}>{a.nom}</option>)}
                          </select>
                        </label>
                      )}
                      <div className="mt-3 flex items-center justify-between">
                        <Stepper petit valeur={l.quantite} label={l.plat.nom} onMoins={() => panier.changer(l.cle, -1)} onPlus={() => panier.changer(l.cle, 1)} />
                        <span className="text-[0.88rem] text-brun-3">{euros(l.plat.prix)} l'unité</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {nb > 0 && boissonsAProposer.map(b => (
              <div key={b.id} className="mt-2 flex items-center gap-3 rounded-2xl bg-creme-2/70 p-3">
                <PhotoPlat src={b.photo_url} alt="" className="h-12 w-14 shrink-0 rounded-xl" />
                <p className="min-w-0 flex-1 text-[0.95rem] text-brun"><span className="font-semibold">Avec un {b.nom.toLowerCase()}{'\u00a0'}?</span> <span className="text-brun-2">{euros(b.prix)}</span></p>
                <button type="button" onClick={() => panier.ajouter(b.id, null, 1)} className="flex items-center gap-1.5 rounded-full bg-brun px-4 py-2 text-[0.9rem] font-semibold text-creme">
                  <Icone nom="plus" className="h-4 w-4" />Ajouter
                </button>
              </div>
            ))}
            {faute('panier')}
          </section>

          {/* 2. Retrait ou livraison */}
          <section className="mt-5 rounded-[1.6rem] bg-[#fffdf6] p-5 ring-1 ring-brun/8 md:p-7">
            <h2 className="font-display text-[1.4rem] font-extrabold text-brun">2. Retrait ou livraison ?</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Mode de réception">
              {([
                ['retrait', 'sac', `Retrait à ${villeRetrait(cfg)}`, `${JOURS[cfg.jour_service ?? 6]} dès ${heureFr(cfg.retrait_des || '13:00')}, gratuit`],
                ['livraison', 'scooter', 'Livraison', `À ${villeRetrait(cfg)} et alentours`],
              ] as const).map(([m, i, t, d]) => (
                <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => { setMode(m); setCreneau('') }}
                  className={`flex items-center gap-4 rounded-2xl p-4 text-left transition ${mode === m ? 'bg-brun text-creme shadow-lg' : 'bg-creme-2/70 text-brun ring-1 ring-brun/10 hover:ring-brun/25'}`}>
                  <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${mode === m ? 'bg-creme/12 text-sable-clair' : 'bg-white text-terre'}`}><Icone nom={i} className="h-6 w-6" /></span>
                  <span>
                    <span className="block font-semibold">{t}</span>
                    <span className={`block text-[0.92rem] first-letter:uppercase ${mode === m ? 'text-creme/70' : 'text-brun-2'}`}>{d}</span>
                  </span>
                </button>
              ))}
            </div>

            {mode === 'livraison' && (
              <div className="mt-5 grid gap-4">
                <div id="champ-zone">
                  <label htmlFor="zone" className={etiquette}>Votre ville</label>
                  <select id="zone" value={zone} onChange={e => setZone(e.target.value)} className={champ}>
                    <option value="">Choisir…</option>
                    {zones.map(z => <option key={z.nom} value={z.nom}>{z.nom}{z.frais !== null ? ` : ${euros(z.frais)}` : z.note ? ` : ${z.note.toLowerCase()}` : ' : tarif confirmé sur WhatsApp'}</option>)}
                  </select>
                  {zoneObj?.note && <p className="mt-2 text-[0.93rem] text-brun-2">{zoneObj.note}. Le tarif vous est confirmé sur WhatsApp.</p>}
                  {zoneObj && zoneObj.frais === null && !zoneObj.note && <p className="mt-2 text-[0.93rem] text-brun-2">Le tarif de livraison pour {zoneObj.nom} vous est confirmé sur WhatsApp.</p>}
                  {faute('zone')}
                </div>
                <div id="champ-adresse">
                  <label htmlFor="adresse" className={etiquette}>Adresse de livraison</label>
                  <input id="adresse" value={adresse} onChange={e => setAdresse(e.target.value)} autoComplete="street-address" placeholder="N°, rue, code postal" className={champ} />
                  {faute('adresse')}
                </div>
              </div>
            )}

            {creneaux.length > 0 && (
              <fieldset id="champ-creneau" className="mt-5">
                <legend className={etiquette}>{mode === 'retrait' ? 'Votre créneau de retrait' : 'Créneau de livraison souhaité'}</legend>
                <div className="flex flex-wrap gap-2.5">
                  {creneaux.map(c => (
                    <button key={c} type="button" onClick={() => setCreneau(c)} aria-pressed={creneau === c}
                      className={`rounded-full px-4 py-2.5 font-cond text-[1.1rem] font-bold tracking-wide transition ${creneau === c ? 'bg-braise text-white shadow' : 'bg-creme-2/80 text-brun ring-1 ring-brun/10 hover:ring-brun/30'}`}>
                      {c}
                    </button>
                  ))}
                </div>
                {faute('creneau')}
              </fieldset>
            )}
          </section>

          {/* 3. Coordonnées */}
          <section className="mt-5 rounded-[1.6rem] bg-[#fffdf6] p-5 ring-1 ring-brun/8 md:p-7">
            <h2 className="font-display text-[1.4rem] font-extrabold text-brun">3. Vos coordonnées</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div id="champ-nom">
                <label htmlFor="nom" className={etiquette}>Nom et prénom</label>
                <input id="nom" value={nom} onChange={e => setNom(e.target.value)} autoComplete="name" placeholder="Ex. : Marie Kamga" className={champ} />
                {faute('nom')}
              </div>
              <div id="champ-tel">
                <label htmlFor="tel" className={etiquette}>Téléphone (WhatsApp)</label>
                <input id="tel" value={tel} onChange={e => setTel(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="06 12 34 56 78" className={champ} />
                {faute('tel')}
              </div>
            </div>
            <div className="mt-4">
              <label htmlFor="note" className={etiquette}>Une précision ? <span className="font-normal text-brun-3">(facultatif)</span></label>
              <textarea id="note" value={note} onChange={e => setNote(e.target.value)} rows={2} maxLength={300} placeholder="Piment à part, allergie, code du portail…" className={champ} />
            </div>
          </section>
        </div>

        {/* Récapitulatif */}
        <aside className="mt-5 lg:sticky lg:top-24 lg:mt-[5.6rem] lg:self-start">
          <div className="rounded-[1.6rem] bg-brun p-6 text-creme md:p-7">
            <h2 className="font-display text-[1.35rem] font-bold">Récapitulatif</h2>
            <dl className="mt-4 space-y-2.5 text-creme/85">
              <div className="flex justify-between"><dt>{pl(nbPlats, 'plat')}{nbBoissons > 0 ? `, ${pl(nbBoissons, 'boisson')}` : ''}</dt><dd className="tabular">{euros(sousTotal)}</dd></div>
              <div className="flex justify-between gap-4">
                <dt>{mode === 'retrait' ? 'Retrait' : `Livraison${zoneObj ? ` ${zoneObj.nom}` : ''}`}</dt>
                <dd className="text-right tabular">{mode === 'retrait' ? 'Gratuit' : fraisConnus === undefined ? 'Choisissez la ville' : fraisConnus === null ? 'À confirmer' : euros(fraisConnus)}</dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-creme/15 pt-3 text-creme">
                <dt className="font-semibold">Total</dt>
                <dd className="font-cond text-[2rem] font-extrabold leading-none text-sable-clair tabular">{euros(total)}{mode === 'livraison' && fraisConnus === null ? <span className="ml-1 font-sans text-[0.9rem] font-medium text-creme/70">+ livraison</span> : null}</dd>
              </div>
              {r.acompte_pourcent > 0 && total > 0 && (
                <div className="rounded-xl bg-creme/[0.08] p-3 text-[0.93rem]">
                  <div className="flex justify-between font-semibold text-creme"><dt>Acompte pour valider ({r.acompte_pourcent} %)</dt><dd className="tabular">{euros(acompte)}</dd></div>
                  <p className="mt-1 text-creme/65">Le reste ({euros(total - acompte)}) se règle {mode === 'retrait' ? 'au retrait' : 'à la livraison'}.</p>
                </div>
              )}
            </dl>
            {erreurEnvoi && <p role="alert" className="mt-4 rounded-xl bg-braise/25 p-3 text-[0.95rem] text-[#ffd9c4]">{erreurEnvoi}</p>}
            <button type="submit" disabled={envoi || !ouvert}
              className="mt-5 hidden w-full items-center justify-center gap-2.5 rounded-2xl bg-wa py-4 text-[1.05rem] font-semibold text-brun shadow-[0_14px_28px_-14px_rgba(37,211,102,.8)] transition hover:brightness-105 disabled:opacity-60 lg:flex">
              {envoi ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-brun/30 border-t-brun" /> : <IconeWhatsApp className="h-5 w-5" />}
              {envoi ? 'Préparation du message…' : 'Envoyer ma commande sur WhatsApp'}
            </button>
            <p className="mt-4 text-[0.9rem] leading-relaxed text-creme/60">
              Rien n'est payé sur le site. Votre commande arrive sur WhatsApp, déjà rédigée : Saveurs Nomades vous la confirme{r.acompte_pourcent > 0 ? ' et vous indique comment régler l\'acompte' : ''}.
            </p>
            {demo && (
              <p className="mt-4 rounded-xl border border-dashed border-sable/50 p-3 text-[0.85rem] leading-relaxed text-sable-clair/90">
                Maquette de démonstration : le message s'ouvre sur le WhatsApp de {cfg.demo?.concepteur || 'son concepteur'}, qui a réalisé ce site.
                Une fois le site en ligne, les commandes arrivent directement sur le WhatsApp de Saveurs Nomades.
              </p>
            )}
          </div>
        </aside>

        {/* Bouton d'envoi toujours visible sur mobile */}
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-brun/10 bg-creme/95 px-4 pt-3 backdrop-blur-xl lg:hidden" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
          <button type="submit" disabled={envoi || !ouvert}
            className="flex w-full items-center justify-between gap-3 rounded-2xl bg-wa px-5 py-4 font-semibold text-brun shadow-[0_12px_24px_-14px_rgba(37,211,102,.9)] disabled:opacity-60">
            <span className="flex items-center gap-2.5">
              {envoi ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-brun/30 border-t-brun" /> : <IconeWhatsApp className="h-5 w-5" />}
              {envoi ? 'Préparation…' : 'Envoyer sur WhatsApp'}
            </span>
            <span className="font-cond text-[1.35rem] font-extrabold tabular">{euros(total)}</span>
          </button>
        </div>
      </form>
    </div>
  )
}

