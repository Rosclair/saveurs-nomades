import { useMemo, useState } from 'react'
import { dateLongue, euros, pl, versCentimes } from '../lib/format'
import { supabase } from '../lib/supabase'
import { CATEGORIES, type Plat } from '../lib/types'
import { lienPartage, messageMenu } from '../lib/whatsapp'
import { champ, Icone, IconeWhatsApp, miniature, PhotoPlat } from '../site/ui'
import type { Donnees } from './Admin'
import { Carte, compresser, Interrupteur, Titre } from './outils'

type SetD = React.Dispatch<React.SetStateAction<Donnees | null>>
const estMet = (p: Plat) => !['Accompagnements', 'Boissons', 'Desserts'].includes(p.categorie)

async function majPlats(setD: SetD, d: Donnees, changements: { id: string; champs: Partial<Plat> }[]) {
  setD(x => x ? { ...x, plats: x.plats.map(p => { const c = changements.find(k => k.id === p.id); return c ? { ...p, ...c.champs } : p }) } : x)
  const res = await Promise.all(changements.map(c => supabase.from('resto_plats').update(c.champs).eq('id', c.id)))
  if (res.some(r => r.error)) {
    setD(x => x ? { ...x, plats: d.plats } : x)
    alert('La modification n\'a pas été enregistrée. Vérifiez la connexion.')
  }
}

/* ───────────── Menu de la semaine : cocher / décocher ───────────── */

export function MenuSemaine({ d, setD, date }: { d: Donnees; setD: SetD; date: string }) {
  const actifs = d.plats.filter(p => p.actif)
  const mets = actifs.filter(estMet)
  const accs = actifs.filter(p => p.categorie === 'Accompagnements')
  const boissons = actifs.filter(p => p.categorie === 'Boissons' || p.categorie === 'Desserts')
  const [annonce, setAnnonce] = useState(d.r.config.annonce ?? '')
  const [annonceOk, setAnnonceOk] = useState(false)
  const [copie, setCopie] = useState(false)

  const auMenu = (l: Plat[]) => l.filter(p => p.du_jour)
  const texte = messageMenu(d.r, [...auMenu(mets), ...auMenu(boissons)].filter(p => !p.epuise), auMenu(accs).filter(p => !p.epuise), date, window.location.origin)

  const basculer = (p: Plat) => majPlats(setD, d, [{ id: p.id, champs: p.du_jour ? { du_jour: false, plat_du_chef: false, epuise: false } : { du_jour: true } }])
  const epuiser = (p: Plat) => majPlats(setD, d, [{ id: p.id, champs: { epuise: !p.epuise } }])
  const special = (p: Plat) => majPlats(setD, d, [
    ...d.plats.filter(x => x.plat_du_chef && x.id !== p.id).map(x => ({ id: x.id, champs: { plat_du_chef: false } })),
    { id: p.id, champs: p.plat_du_chef ? { plat_du_chef: false } : { plat_du_chef: true, du_jour: true } },
  ])

  async function enregistrerAnnonce() {
    const config = { ...d.r.config, annonce: annonce.trim() }
    setD(x => x ? { ...x, r: { ...x.r, config } } : x)
    const { error } = await supabase.from('resto_restaurants').update({ config }).eq('id', d.r.id)
    if (!error) { setAnnonceOk(true); setTimeout(() => setAnnonceOk(false), 2000) }
  }
  async function copier() {
    try { await navigator.clipboard.writeText(texte); setCopie(true); setTimeout(() => setCopie(false), 2000) } catch { /* presse-papiers indisponible */ }
  }

  const Ligne = ({ p, avecOptions }: { p: Plat; avecOptions: boolean }) => (
    <li className={`flex items-center gap-3 p-3 sm:gap-4 sm:p-4 ${p.du_jour ? 'bg-olive/[0.05]' : ''}`}>
      <PhotoPlat src={miniature(p.photo_url)} alt="" className={`h-14 w-14 shrink-0 rounded-2xl ${p.du_jour ? '' : 'opacity-55 grayscale'}`} />
      <div className="min-w-0 flex-1">
        <p className={`truncate font-semibold ${p.du_jour ? 'text-brun' : 'text-brun-3'}`}>{p.nom}</p>
        <p className="text-[0.88rem] text-brun-3">
          {p.prix > 0 ? euros(p.prix) : 'Inclus'}
          {p.plat_du_chef && <span className="ml-2 font-semibold text-braise">Spécial de la semaine</span>}
          {p.epuise && <span className="ml-2 font-semibold text-braise">Épuisé</span>}
        </p>
      </div>
      {avecOptions && (
        <>
          <button onClick={() => special(p)} title="Spécial de la semaine" aria-pressed={p.plat_du_chef} aria-label={`Spécial de la semaine : ${p.nom}`}
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-full transition ${p.plat_du_chef ? 'bg-braise text-white' : 'text-brun/25 hover:text-braise'}`}>
            <Icone nom="couronne" className="h-5 w-5" />
          </button>
          {p.du_jour && (
            <button onClick={() => epuiser(p)} aria-pressed={p.epuise}
              className={`hidden shrink-0 rounded-full px-3 py-1.5 text-[0.85rem] font-semibold sm:block ${p.epuise ? 'bg-braise text-white' : 'text-brun-3 ring-1 ring-brun/15 hover:text-braise'}`}>
              Épuisé
            </button>
          )}
        </>
      )}
      <Interrupteur actif={p.du_jour} onClick={() => basculer(p)} label={`${p.nom} au menu`} />
    </li>
  )

  return (
    <div>
      <Titre sous={<>Cochez ce que vous cuisinez pour <strong className="font-semibold text-brun">{dateLongue(date)}</strong>. Le site se met à jour tout de suite.</>}>Menu de la semaine</Titre>

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-5">
          <Carte className="overflow-hidden">
            <div className="flex items-baseline justify-between px-4 pb-2 pt-4 sm:px-5">
              <h2 className="font-display text-[1.2rem] font-extrabold text-brun">Plats et grillades</h2>
              <span className="text-[0.9rem] text-brun-3">{pl(auMenu(mets).length, 'au menu', 'au menu')}</span>
            </div>
            <ul className="divide-y divide-brun/8">{mets.map(p => <Ligne key={p.id} p={p} avecOptions />)}</ul>
            <p className="flex items-center gap-2 border-t border-brun/8 px-5 py-3 text-[0.88rem] text-brun-3"><Icone nom="couronne" className="h-4 w-4 text-braise" />= spécial de la semaine, mis en avant en haut du menu. « Épuisé » grise le plat sans le retirer.</p>
          </Carte>
          <Carte className="overflow-hidden">
            <h2 className="px-4 pb-2 pt-4 font-display text-[1.2rem] font-extrabold text-brun sm:px-5">Accompagnements au choix</h2>
            <ul className="divide-y divide-brun/8">{accs.map(p => <Ligne key={p.id} p={p} avecOptions={false} />)}</ul>
          </Carte>
          {boissons.length > 0 && (
            <Carte className="overflow-hidden">
              <h2 className="px-4 pb-2 pt-4 font-display text-[1.2rem] font-extrabold text-brun sm:px-5">Boissons</h2>
              <ul className="divide-y divide-brun/8">{boissons.map(p => <Ligne key={p.id} p={p} avecOptions={false} />)}</ul>
            </Carte>
          )}
        </div>

        <div className="space-y-5">
          <Carte className="p-5">
            <h2 className="font-display text-[1.2rem] font-extrabold text-brun">Message en haut du site</h2>
            <p className="mt-1 text-[0.93rem] text-brun-2">Une nouveauté, un retour très attendu, une date de fermeture…</p>
            <textarea value={annonce} onChange={e => setAnnonce(e.target.value)} rows={3} maxLength={160} placeholder="Ex. : Les grillades sont de retour ce samedi !" className={`${champ} mt-3`} />
            <div className="mt-3 flex items-center gap-3">
              <button onClick={enregistrerAnnonce} className="rounded-full bg-brun px-5 py-2.5 font-semibold text-creme">Enregistrer</button>
              {annonceOk && <span className="flex items-center gap-1.5 font-semibold text-olive"><Icone nom="check" className="h-5 w-5" />Publié</span>}
              {annonce.trim() && <button onClick={() => setAnnonce('')} className="text-[0.9rem] text-brun-3 underline">Vider</button>}
            </div>
          </Carte>
          <Carte className="p-5">
            <h2 className="font-display text-[1.2rem] font-extrabold text-brun">Le menu, prêt à publier</h2>
            <p className="mt-1 text-[0.93rem] text-brun-2">Pour votre statut WhatsApp, vos groupes ou Facebook, avec le lien pour commander.</p>
            <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap rounded-2xl bg-creme-2/70 p-4 font-sans text-[0.9rem] leading-relaxed text-brun">{texte}</pre>
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={copier} className="inline-flex items-center gap-2 rounded-full bg-brun px-4 py-2.5 font-semibold text-creme"><Icone nom={copie ? 'check' : 'copie'} className="h-5 w-5" />{copie ? 'Copié' : 'Copier le texte'}</button>
              <a href={lienPartage(texte)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-wa px-4 py-2.5 font-semibold text-brun"><IconeWhatsApp className="h-5 w-5" />Partager</a>
            </div>
          </Carte>
        </div>
      </div>
    </div>
  )
}

/* ───────────── Mes plats : le catalogue ───────────── */

export function MesPlats({ d, setD, recharger }: { d: Donnees; setD: SetD; recharger: () => Promise<void> }) {
  const [edition, setEdition] = useState<Plat | 'nouveau' | null>(null)
  const envies = useMemo(() => {
    const m = new Map<string, { n: number; demo: number }>()
    d.envies.forEach(e => { const v = m.get(e.plat_id) ?? { n: 0, demo: 0 }; v.n++; if (e.demo) v.demo++; m.set(e.plat_id, v) })
    return [...m].map(([id, v]) => ({ plat: d.plats.find(p => p.id === id), ...v })).filter(x => x.plat).sort((a, b) => b.n - a.n)
  }, [d.envies, d.plats])
  const max = Math.max(1, ...envies.map(e => e.n))
  const groupes = CATEGORIES.map(c => [c, d.plats.filter(p => p.categorie === c)] as const).filter(([, l]) => l.length)

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Titre sous={`${pl(d.plats.length, 'recette')} dans votre carnet. Ajoutez une photo prise au téléphone, elle est optimisée automatiquement.`}>Mes plats</Titre>
        <button onClick={() => setEdition('nouveau')} className="mb-5 inline-flex items-center gap-2 rounded-full bg-terre px-5 py-3 font-semibold text-white shadow-[0_10px_20px_-12px_rgba(169,86,42,.9)]"><Icone nom="plus" className="h-5 w-5" />Ajouter un plat</button>
      </div>

      {envies.length > 0 && (
        <Carte className="mb-6 p-5">
          <h2 className="flex items-center gap-2 font-display text-[1.2rem] font-extrabold text-brun"><Icone nom="coeur-plein" className="h-5 w-5 text-braise" />Les plats que vos clients réclament</h2>
          <p className="mt-1 text-[0.93rem] text-brun-2">Chaque « Je le réclame » du site, une fois par personne.{envies.some(e => e.demo) ? ' Les chiffres actuels sont des données de démonstration.' : ''}</p>
          <ul className="mt-4 space-y-3">
            {envies.slice(0, 6).map(e => (
              <li key={e.plat!.id} className="flex items-center gap-3">
                <span className="w-40 shrink-0 truncate font-semibold text-brun sm:w-52">{e.plat!.nom}</span>
                <span className="h-3 flex-1 overflow-hidden rounded-full bg-creme-2"><span className="block h-full rounded-full bg-braise" style={{ width: `${(e.n / max) * 100}%` }} /></span>
                <span className="w-8 text-right font-cond text-[1.2rem] font-extrabold text-brun tabular">{e.n}</span>
                {!e.plat!.du_jour
                  ? <button onClick={() => majPlats(setD, d, [{ id: e.plat!.id, champs: { du_jour: true } }])} className="hidden shrink-0 rounded-full px-3 py-1.5 text-[0.85rem] font-semibold text-olive ring-1 ring-olive/30 hover:bg-olive hover:text-creme sm:block">Mettre au menu</button>
                  : <span className="hidden w-[7.6rem] shrink-0 text-center text-[0.85rem] font-semibold text-olive sm:block">Au menu</span>}
              </li>
            ))}
          </ul>
        </Carte>
      )}

      {groupes.map(([cat, liste]) => (
        <section key={cat} className="mb-6">
          <h2 className="mb-3 font-display text-[1.2rem] font-extrabold text-brun">{cat}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {liste.map(p => (
              <button key={p.id} onClick={() => setEdition(p)} className="flex items-center gap-3 rounded-2xl bg-[#fffdf6] p-3 text-left ring-1 ring-brun/8 transition hover:ring-2 hover:ring-sable">
                <PhotoPlat src={miniature(p.photo_url)} alt="" className={`h-16 w-16 shrink-0 rounded-xl ${p.actif ? '' : 'opacity-40 grayscale'}`} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-brun">{p.nom}</span>
                  <span className="text-[0.88rem] text-brun-3">{p.prix > 0 ? euros(p.prix) : 'Inclus'}{p.du_jour ? ', au menu' : ''}{!p.actif ? ', masqué' : ''}</span>
                </span>
                <Icone nom="crayon" className="h-5 w-5 shrink-0 text-brun/30" />
              </button>
            ))}
          </div>
        </section>
      ))}

      {edition && <FichePlat d={d} plat={edition === 'nouveau' ? null : edition} onFermer={() => setEdition(null)} onFait={async () => { setEdition(null); await recharger() }} />}
    </div>
  )
}

function FichePlat({ d, plat, onFermer, onFait }: { d: Donnees; plat: Plat | null; onFermer: () => void; onFait: () => Promise<void> }) {
  const [f, setF] = useState({
    nom: plat?.nom ?? '', description: plat?.description ?? '', prix: plat ? String(plat.prix / 100).replace('.', ',') : '',
    categorie: plat?.categorie ?? 'Plats', origine: plat?.origine ?? '', histoire: plat?.histoire ?? '', badge: plat?.badge ?? '',
    incontournable: plat?.incontournable ?? false, avec_accompagnement: plat?.avec_accompagnement ?? true, actif: plat?.actif ?? true,
  })
  const [photo, setPhoto] = useState<File | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState('')
  const apercu = useMemo(() => photo ? URL.createObjectURL(photo) : null, [photo])
  const accomp = f.categorie === 'Accompagnements'

  async function enregistrer(e: React.FormEvent) {
    e.preventDefault()
    const prix = accomp ? 0 : versCentimes(f.prix)
    if (!f.nom.trim()) { setErreur('Indiquez le nom du plat.'); return }
    if (prix === null) { setErreur('Indiquez le prix, par exemple 18 ou 18,50.'); return }
    setEnvoi(true); setErreur('')
    try {
      let photo_url = plat?.photo_url ?? null
      if (photo) {
        const blob = await compresser(photo)
        const chemin = `${d.r.id}/${crypto.randomUUID()}.webp`
        const { error } = await supabase.storage.from('resto-photos').upload(chemin, blob, { contentType: 'image/webp', cacheControl: '31536000' })
        if (error) throw error
        photo_url = supabase.storage.from('resto-photos').getPublicUrl(chemin).data.publicUrl
      }
      const val = {
        nom: f.nom.trim(), description: f.description.trim() || null, prix, categorie: f.categorie, photo_url,
        origine: f.origine.trim() || null, histoire: f.histoire.trim() || null, badge: f.badge.trim() || null,
        incontournable: !accomp && f.incontournable, avec_accompagnement: !accomp && f.categorie !== 'Boissons' && f.avec_accompagnement, actif: f.actif,
      }
      const { error } = plat
        ? await supabase.from('resto_plats').update(val).eq('id', plat.id)
        : await supabase.from('resto_plats').insert({ ...val, restaurant_id: d.r.id, ordre: Math.max(0, ...d.plats.map(p => p.ordre)) + 1, du_jour: false })
      if (error) throw error
      await onFait()
    } catch {
      setErreur('L\'enregistrement a échoué. Vérifiez la connexion puis réessayez.')
    } finally { setEnvoi(false) }
  }

  async function supprimer() {
    if (!plat || !confirm(`Supprimer définitivement « ${plat.nom} » ? Les commandes passées gardent leur contenu.`)) return
    await supabase.from('resto_plats').delete().eq('id', plat.id)
    await onFait()
  }

  const case_ = (k: 'incontournable' | 'avec_accompagnement' | 'actif', t: string, s: string) => (
    <label className="flex items-start gap-3 rounded-2xl bg-white p-3 ring-1 ring-brun/10">
      <input type="checkbox" checked={f[k]} onChange={e => setF({ ...f, [k]: e.target.checked })} className="mt-1 h-5 w-5 accent-[#5f6a31]" />
      <span><span className="block font-semibold text-brun">{t}</span><span className="text-[0.88rem] text-brun-3">{s}</span></span>
    </label>
  )

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={plat ? `Modifier ${plat.nom}` : 'Nouveau plat'}>
      <div className="fond-apparait absolute inset-0 bg-brun/60" onClick={onFermer} />
      <form onSubmit={enregistrer} className="feuille-monte relative max-h-[94dvh] w-full max-w-xl overflow-y-auto rounded-t-[2rem] bg-creme p-6 sm:rounded-[2rem] sm:p-7">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[1.7rem] font-black text-brun">{plat ? 'Modifier le plat' : 'Nouveau plat'}</h2>
          <button type="button" onClick={onFermer} aria-label="Fermer" className="grid h-11 w-11 place-items-center rounded-full bg-white text-brun"><Icone nom="croix" className="h-5 w-5" /></button>
        </div>
        <label className="mt-5 flex cursor-pointer items-center gap-4 rounded-2xl bg-white p-3 ring-1 ring-brun/10">
          {apercu ? <img src={apercu} alt="" className="h-20 w-20 rounded-xl object-cover" />
            : plat?.photo_url ? <img src={miniature(plat.photo_url) ?? ''} alt="" className="h-20 w-20 rounded-xl object-cover" />
            : <span className="grid h-20 w-20 place-items-center rounded-xl bg-creme-2 text-brun-3"><Icone nom="photo" className="h-8 w-8" /></span>}
          <span><span className="block font-semibold text-brun">Photo du plat</span><span className="text-[0.9rem] text-brun-3">Touchez pour choisir ou prendre une photo</span></span>
          <input type="file" accept="image/*" className="sr-only" onChange={e => setPhoto(e.target.files?.[0] ?? null)} />
        </label>
        <div className="mt-4 grid gap-3">
          <input value={f.nom} onChange={e => setF({ ...f, nom: e.target.value })} placeholder="Nom du plat" className={champ} />
          <textarea value={f.description} onChange={e => setF({ ...f, description: e.target.value })} placeholder="Description courte (ce qu'il y a dans le plat)" rows={2} maxLength={220} className={champ} />
          <div className="grid grid-cols-2 gap-3">
            <select value={f.categorie} onChange={e => setF({ ...f, categorie: e.target.value })} className={champ} aria-label="Catégorie">
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
            {!accomp && <input value={f.prix} onChange={e => setF({ ...f, prix: e.target.value })} inputMode="decimal" placeholder="Prix en €" className={champ} aria-label="Prix en euros" />}
          </div>
          {!accomp && <>
            <input value={f.origine} onChange={e => setF({ ...f, origine: e.target.value })} placeholder="Origine (ex. : Sud-Ouest du Cameroun)" className={champ} />
            <input value={f.histoire} onChange={e => setF({ ...f, histoire: e.target.value })} placeholder="Petite histoire du plat (facultatif)" className={champ} />
            <input value={f.badge} onChange={e => setF({ ...f, badge: e.target.value })} list="badges" placeholder="Étiquette (ex. : Best-seller, De retour, Nouveau)" className={champ} />
            <datalist id="badges"><option value="Best-seller" /><option value="De retour" /><option value="Nouveau" /><option value="Fait maison" /></datalist>
            {f.categorie !== 'Boissons' && f.categorie !== 'Desserts' && case_('avec_accompagnement', 'Servi avec un accompagnement au choix', 'Le client choisit parmi les accompagnements de la semaine.')}
            {case_('incontournable', 'Incontournable', 'Affiche « Tous les week-ends » sur la carte du plat.')}
          </>}
          {case_('actif', 'Visible dans le catalogue', 'Décochez pour le masquer complètement du site.')}
        </div>
        {erreur && <p role="alert" className="mt-4 font-medium text-braise">{erreur}</p>}
        <button disabled={envoi} className="mt-6 w-full rounded-2xl bg-brun py-4 font-semibold text-creme transition hover:bg-terre disabled:opacity-60">{envoi ? 'Enregistrement…' : 'Enregistrer'}</button>
        {plat && <button type="button" onClick={supprimer} className="mt-3 flex w-full items-center justify-center gap-2 py-2 font-semibold text-braise"><Icone nom="poubelle" className="h-5 w-5" />Supprimer ce plat</button>}
      </form>
    </div>
  )
}
