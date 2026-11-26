import { useState } from 'react'
import { euros, JOURS, pl, versCentimes } from '../lib/format'
import { supabase } from '../lib/supabase'
import type { Config, Zone } from '../lib/types'
import { champ, Icone } from '../site/ui'
import type { Donnees } from './Admin'
import { Carte, Interrupteur, Titre } from './outils'

type SetD = React.Dispatch<React.SetStateAction<Donnees | null>>
type ZoneSaisie = { nom: string; frais: string; note: string }

function Creneaux({ titre, liste, onChange }: { titre: string; liste: string[]; onChange: (l: string[]) => void }) {
  const [nouveau, setNouveau] = useState('')
  const ajouter = () => { const v = nouveau.trim(); if (v && !liste.includes(v)) onChange([...liste, v]); setNouveau('') }
  return (
    <div>
      <p className="mb-2 font-semibold text-brun">{titre}</p>
      <ul className="flex flex-wrap gap-2">
        {liste.map(c => (
          <li key={c} className="flex items-center gap-1 rounded-full bg-white py-1.5 pl-3 pr-1.5 ring-1 ring-brun/10">
            <span className="font-cond text-[1.05rem] font-bold">{c}</span>
            <button type="button" onClick={() => onChange(liste.filter(x => x !== c))} aria-label={`Retirer ${c}`} className="grid h-6 w-6 place-items-center rounded-full text-brun-3 hover:bg-creme-2 hover:text-braise"><Icone nom="croix" className="h-3.5 w-3.5" /></button>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex gap-2">
        <input value={nouveau} onChange={e => setNouveau(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); ajouter() } }} placeholder="Ex. : 18h – 19h" className={`${champ} py-2.5`} />
        <button type="button" onClick={ajouter} className="shrink-0 rounded-2xl bg-brun px-4 font-semibold text-creme">Ajouter</button>
      </div>
    </div>
  )
}

export function Reglages({ d, setD }: { d: Donnees; setD: SetD }) {
  const c = d.r.config
  const [f, setF] = useState({
    jour_limite: String(c.jour_limite ?? 5), heure_limite: c.heure_limite || '12:00',
    jour_service: String(c.jour_service ?? 6), retrait_des: c.retrait_des || '13:00',
    creneaux_retrait: c.creneaux_retrait ?? [], creneaux_livraison: c.creneaux_livraison ?? [],
    adresse_retrait: c.adresse_retrait ?? '', acompte: String(d.r.acompte_pourcent ?? 0),
    whatsapp: d.r.whatsapp, telephone: d.r.telephone ?? '', facebook: c.facebook ?? '', instagram: c.instagram ?? '',
    demo: c.demo?.actif ?? false,
  })
  const [zones, setZones] = useState<ZoneSaisie[]>(() => (c.zones ?? []).map(z => ({ nom: z.nom, frais: z.frais === null ? '' : String(z.frais / 100).replace('.', ','), note: z.note ?? '' })))
  const [etat, setEtat] = useState<'' | 'envoi' | 'ok' | 'erreur'>('')
  const nbDemo = d.commandes.filter(x => x.demo).length
  const nbEnviesDemo = d.envies.filter(x => x.demo).length

  async function enregistrer() {
    setEtat('envoi')
    const zonesPropres: Zone[] = zones.filter(z => z.nom.trim()).map(z => ({ nom: z.nom.trim(), frais: z.frais.trim() ? versCentimes(z.frais) : null, ...(z.note.trim() ? { note: z.note.trim() } : {}) }))
    const config: Config = {
      ...c,
      jour_limite: Number(f.jour_limite), heure_limite: f.heure_limite, jour_service: Number(f.jour_service), retrait_des: f.retrait_des,
      creneaux_retrait: f.creneaux_retrait, creneaux_livraison: f.creneaux_livraison, adresse_retrait: f.adresse_retrait.trim(),
      zones: zonesPropres, facebook: f.facebook.trim(), instagram: f.instagram.trim(),
      demo: { ...(c.demo ?? {}), actif: f.demo },
    }
    const acompte = Math.max(0, Math.min(100, parseInt(f.acompte, 10) || 0))
    const champs = { config, acompte_pourcent: acompte, whatsapp: f.whatsapp.replace(/\D/g, ''), telephone: f.telephone.trim() || null }
    const { error } = await supabase.from('resto_restaurants').update(champs).eq('id', d.r.id)
    if (error) { setEtat('erreur'); return }
    setD(x => x ? { ...x, r: { ...x.r, ...champs } } : x)
    setEtat('ok')
    setTimeout(() => setEtat(''), 2500)
  }

  async function viderDemo() {
    if (!confirm(`Supprimer les ${pl(nbDemo, 'commande')} et ${pl(nbEnviesDemo, 'envie')} de démonstration ? Les vraies commandes ne sont pas touchées.`)) return
    await Promise.all([
      supabase.from('resto_commandes').delete().eq('restaurant_id', d.r.id).eq('demo', true),
      supabase.from('resto_reclamations').delete().eq('restaurant_id', d.r.id).eq('demo', true),
    ])
    setD(x => x ? { ...x, commandes: x.commandes.filter(k => !k.demo), envies: x.envies.filter(k => !k.demo) } : x)
  }

  const jours = [1, 2, 3, 4, 5, 6, 0]
  const etiquette = 'mb-1.5 block font-semibold text-brun'

  return (
    <div className="pb-24">
      <Titre sous="Date limite, créneaux, livraison : tout ce qui s'affiche sur le site.">Réglages</Titre>
      <div className="grid gap-5 lg:grid-cols-2">
        <Carte className="p-5">
          <h2 className="font-display text-[1.2rem] font-extrabold text-brun">Le rythme de la semaine</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <label><span className={etiquette}>Jour du service</span>
              <select value={f.jour_service} onChange={e => setF({ ...f, jour_service: e.target.value })} className={champ}>{jours.map(j => <option key={j} value={j}>{JOURS[j]}</option>)}</select></label>
            <label><span className={etiquette}>Retrait dès</span>
              <input type="time" value={f.retrait_des} onChange={e => setF({ ...f, retrait_des: e.target.value })} className={champ} /></label>
            <label><span className={etiquette}>Commandes jusqu'au</span>
              <select value={f.jour_limite} onChange={e => setF({ ...f, jour_limite: e.target.value })} className={champ}>{jours.map(j => <option key={j} value={j}>{JOURS[j]}</option>)}</select></label>
            <label><span className={etiquette}>à</span>
              <input type="time" value={f.heure_limite} onChange={e => setF({ ...f, heure_limite: e.target.value })} className={champ} /></label>
          </div>
          <p className="mt-3 text-[0.9rem] text-brun-3">Après la date limite, le site passe tout seul au service suivant.</p>
          <div className="mt-5 space-y-5">
            <Creneaux titre="Créneaux de retrait" liste={f.creneaux_retrait} onChange={l => setF({ ...f, creneaux_retrait: l })} />
            <Creneaux titre="Créneaux de livraison" liste={f.creneaux_livraison} onChange={l => setF({ ...f, creneaux_livraison: l })} />
          </div>
        </Carte>

        <Carte className="p-5">
          <h2 className="font-display text-[1.2rem] font-extrabold text-brun">Villes et frais de livraison</h2>
          <p className="mt-1 text-[0.9rem] text-brun-3">Laissez le prix vide pour « tarif confirmé sur WhatsApp ».</p>
          <ul className="mt-4 space-y-2">
            {zones.map((z, i) => (
              <li key={i} className="grid grid-cols-[1fr_5.5rem_auto] gap-2">
                <input value={z.nom} onChange={e => setZones(zones.map((x, k) => k === i ? { ...x, nom: e.target.value } : x))} placeholder="Ville" aria-label="Ville" className={`${champ} py-2.5`} />
                <input value={z.frais} onChange={e => setZones(zones.map((x, k) => k === i ? { ...x, frais: e.target.value } : x))} inputMode="decimal" placeholder="€" aria-label={`Frais pour ${z.nom}`} className={`${champ} py-2.5`} />
                <button type="button" onClick={() => setZones(zones.filter((_, k) => k !== i))} aria-label={`Retirer ${z.nom}`} className="grid w-10 place-items-center rounded-xl text-brun-3 hover:text-braise"><Icone nom="poubelle" className="h-5 w-5" /></button>
                {z.note && <input value={z.note} onChange={e => setZones(zones.map((x, k) => k === i ? { ...x, note: e.target.value } : x))} aria-label={`Précision pour ${z.nom}`} className={`${champ} col-span-2 py-2 text-[0.92rem]`} />}
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setZones([...zones, { nom: '', frais: '', note: '' }])} className="mt-3 inline-flex items-center gap-2 font-semibold text-terre"><Icone nom="plus" className="h-5 w-5" />Ajouter une ville</button>
          <p className="mt-3 text-[0.9rem] text-brun-3">Exemple affiché : {zones[0]?.nom || 'Éragny'} {zones[0]?.frais ? euros(versCentimes(zones[0].frais) ?? 0) : '(tarif confirmé)'}</p>
        </Carte>

        <Carte className="p-5">
          <h2 className="font-display text-[1.2rem] font-extrabold text-brun">Paiement et contact</h2>
          <div className="mt-4 grid gap-3">
            <label><span className={etiquette}>Acompte demandé pour valider (%)</span>
              <input value={f.acompte} onChange={e => setF({ ...f, acompte: e.target.value })} inputMode="numeric" className={champ} /></label>
            <label><span className={etiquette}>WhatsApp qui reçoit les commandes</span>
              <input value={f.whatsapp} onChange={e => setF({ ...f, whatsapp: e.target.value })} inputMode="tel" placeholder="33745688992" className={champ} />
              <span className="mt-1 block text-[0.88rem] text-brun-3">Format international, sans le +. Ex. : 33745688992</span></label>
            <label><span className={etiquette}>Téléphone affiché sur le site</span>
              <input value={f.telephone} onChange={e => setF({ ...f, telephone: e.target.value })} inputMode="tel" className={champ} /></label>
            <label><span className={etiquette}>Adresse de retrait</span>
              <input value={f.adresse_retrait} onChange={e => setF({ ...f, adresse_retrait: e.target.value })} className={champ} /></label>
            <label><span className={etiquette}>Page Facebook (lien)</span>
              <input value={f.facebook} onChange={e => setF({ ...f, facebook: e.target.value })} placeholder="https://facebook.com/…" className={champ} /></label>
            <label><span className={etiquette}>Instagram (lien)</span>
              <input value={f.instagram} onChange={e => setF({ ...f, instagram: e.target.value })} placeholder="https://instagram.com/…" className={champ} /></label>
          </div>
        </Carte>

        <Carte className="p-5">
          <h2 className="font-display text-[1.2rem] font-extrabold text-brun">Démonstration</h2>
          <label className="mt-4 flex items-start justify-between gap-4">
            <span><span className="block font-semibold text-brun">Message « maquette » sur la page de commande</span><span className="text-[0.9rem] text-brun-3">Explique au visiteur que le WhatsApp de démonstration est celui du concepteur du site.</span></span>
            <Interrupteur actif={f.demo} onClick={() => setF({ ...f, demo: !f.demo })} label="Message maquette" />
          </label>
          <div className="mt-5 rounded-2xl bg-creme-2/70 p-4">
            <p className="text-brun">{nbDemo || nbEnviesDemo ? `${pl(nbDemo, 'commande')} et ${pl(nbEnviesDemo, 'envie')} de démonstration sont affichées dans votre espace.` : 'Aucune donnée de démonstration.'}</p>
            {(nbDemo > 0 || nbEnviesDemo > 0) && <button type="button" onClick={viderDemo} className="mt-3 inline-flex items-center gap-2 rounded-full px-4 py-2 font-semibold text-braise ring-1 ring-braise/30 hover:bg-braise hover:text-white"><Icone nom="poubelle" className="h-5 w-5" />Supprimer les données de démonstration</button>}
          </div>
        </Carte>
      </div>

      <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-brun/10 bg-creme/95 px-5 py-3 backdrop-blur" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
        <div className="mx-auto flex max-w-5xl items-center justify-end gap-4">
          {etat === 'ok' && <span className="flex items-center gap-1.5 font-semibold text-olive"><Icone nom="check" className="h-5 w-5" />Enregistré, le site est à jour</span>}
          {etat === 'erreur' && <span className="font-semibold text-braise">L'enregistrement a échoué.</span>}
          <button onClick={enregistrer} disabled={etat === 'envoi'} className="rounded-2xl bg-terre px-7 py-3.5 font-semibold text-white disabled:opacity-60">{etat === 'envoi' ? 'Enregistrement…' : 'Enregistrer les réglages'}</button>
        </div>
      </div>
    </div>
  )
}
