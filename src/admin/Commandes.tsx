import { useMemo, useState } from 'react'
import { dateLongue, euros, ilYa, lienTel, pl, versCentimes } from '../lib/format'
import { supabase } from '../lib/supabase'
import type { Commande, Statut } from '../lib/types'
import { lienWhatsApp, messageAcompte, messagePrete, messageValidee, numeroInternational } from '../lib/whatsapp'
import { Icone, IconeWhatsApp } from '../site/ui'
import type { Donnees } from './Admin'
import { Carte, Titre } from './outils'

type SetD = React.Dispatch<React.SetStateAction<Donnees | null>>

export const STATUTS: Record<Statut, { t: string; c: string }> = {
  nouvelle: { t: 'Acompte à recevoir', c: 'bg-sable/25 text-[#7a520c]' },
  validee: { t: 'Validée', c: 'bg-olive/15 text-olive-fonce' },
  prete: { t: 'Prête', c: 'bg-braise/15 text-braise' },
  remise: { t: 'Remise', c: 'bg-brun/10 text-brun-2' },
  annulee: { t: 'Annulée', c: 'bg-brun/5 text-brun-3' },
}
const ORDRE: Record<Statut, number> = { nouvelle: 0, validee: 1, prete: 2, remise: 3, annulee: 4 }
const encaisse = (c: Commande) => c.statut === 'remise' ? c.total : c.statut === 'validee' || c.statut === 'prete' ? c.acompte : 0
const estBoisson = (cat?: string) => cat === 'Boissons' || cat === 'Desserts'

async function majCommande(setD: SetD, c: Commande, champs: Partial<Commande>) {
  setD(x => x ? { ...x, commandes: x.commandes.map(k => k.id === c.id ? { ...k, ...champs } : k) } : x)
  const { error } = await supabase.from('resto_commandes').update(champs).eq('id', c.id)
  if (error) {
    setD(x => x ? { ...x, commandes: x.commandes.map(k => k.id === c.id ? c : k) } : x)
    alert('La modification n\'a pas été enregistrée. Vérifiez la connexion.')
  }
}

/* ───────────── Liste des commandes du samedi ───────────── */

export function Commandes({ d, date, setD }: { d: Donnees; date: string; setD: SetD }) {
  const [filtre, setFiltre] = useState<'toutes' | Statut>('toutes')
  const [mode, setMode] = useState<'tous' | 'retrait' | 'livraison'>('tous')
  const [q, setQ] = useState('')
  const duJour = d.commandes.filter(c => c.date_service === date)
  const actives = duJour.filter(c => c.statut !== 'annulee')
  const nbPlats = actives.reduce((s, c) => s + c.lignes.filter(l => !estBoisson(l.categorie)).reduce((a, l) => a + l.quantite, 0), 0)
  const ca = actives.reduce((s, c) => s + c.total, 0)
  const recu = actives.reduce((s, c) => s + encaisse(c), 0)
  const aValider = actives.filter(c => c.statut === 'nouvelle').length

  const recherche = q.trim().toLowerCase()
  const liste = duJour
    .filter(c => filtre === 'toutes' || c.statut === filtre)
    .filter(c => mode === 'tous' || c.mode === mode)
    .filter(c => !recherche || `${c.reference} ${c.nom} ${c.telephone} ${c.zone ?? ''}`.toLowerCase().includes(recherche))
    .sort((a, b) => ORDRE[a.statut] - ORDRE[b.statut] || b.created_at.localeCompare(a.created_at))

  const compte = (s: 'toutes' | Statut) => s === 'toutes' ? duJour.length : duJour.filter(c => c.statut === s).length
  const filtres: ('toutes' | Statut)[] = ['toutes', 'nouvelle', 'validee', 'prete', 'remise', 'annulee']

  return (
    <div>
      <Titre sous={`Les commandes reçues pour ${dateLongue(date)}.`}>Commandes</Titre>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {([
          ['Commandes', String(actives.length), aValider ? `${aValider} en attente d'acompte` : 'toutes validées'],
          ['Plats à préparer', String(nbPlats), 'hors boissons'],
          ['Chiffre du samedi', euros(ca), 'hors livraisons à confirmer'],
          ['Déjà encaissé', euros(recu), `reste ${euros(ca - recu)}`],
        ] as const).map(([t, v, s]) => (
          <Carte key={t} className="p-4">
            <p className="text-[0.88rem] text-brun-3">{t}</p>
            <p className="mt-1 font-cond text-[2rem] font-extrabold leading-none text-brun tabular">{v}</p>
            <p className="mt-1.5 text-[0.85rem] text-brun-2">{s}</p>
          </Carte>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-3">
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          {filtres.map(f => (
            <button key={f} onClick={() => setFiltre(f)}
              className={`shrink-0 rounded-full px-4 py-2 text-[0.92rem] font-semibold transition ${filtre === f ? 'bg-brun text-creme' : 'bg-white text-brun ring-1 ring-brun/10'}`}>
              {f === 'toutes' ? 'Toutes' : STATUTS[f].t} ({compte(f)})
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="flex rounded-full bg-white p-1 ring-1 ring-brun/10">
            {(['tous', 'retrait', 'livraison'] as const).map(m => (
              <button key={m} onClick={() => setMode(m)} className={`flex-1 rounded-full px-4 py-1.5 text-[0.92rem] font-semibold sm:flex-none ${mode === m ? 'bg-olive text-creme' : 'text-brun'}`}>
                {m === 'tous' ? 'Tout' : m === 'retrait' ? 'Retraits' : 'Livraisons'}
              </button>
            ))}
          </div>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher un nom, un numéro, une référence…"
            className="flex-1 rounded-full border-0 bg-white px-4 py-2.5 text-brun ring-1 ring-brun/10 placeholder:text-brun-3/70 focus:outline-none focus:ring-2 focus:ring-sable" />
        </div>
      </div>

      {duJour.length === 0 && (
        <Carte className="mt-6 p-10 text-center">
          <p className="font-display text-xl font-bold text-brun">Pas encore de commande pour ce samedi.</p>
          <p className="mt-2 text-brun-2">Les nouvelles commandes s'affichent ici dès qu'un client les envoie, avec une alerte sonore.</p>
        </Carte>
      )}
      {duJour.length > 0 && liste.length === 0 && <p className="mt-6 text-brun-2">Aucune commande ne correspond.</p>}

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {liste.map(c => <CarteCommande key={c.id} c={c} d={d} setD={setD} />)}
      </div>
    </div>
  )
}

function CarteCommande({ c, d, setD }: { c: Commande; d: Donnees; setD: SetD }) {
  const r = d.r
  const wa = (texte: string) => lienWhatsApp(numeroInternational(c.telephone), texte)
  const reste = c.total - c.acompte
  const statut = (s: Statut) => majCommande(setD, c, { statut: s })

  function fixerFrais() {
    const v = prompt(`Frais de livraison pour ${c.zone} (en euros) :`, c.frais_livraison !== null ? String(c.frais_livraison / 100) : '')
    if (v === null) return
    const frais = versCentimes(v)
    if (frais === null) return
    const total = c.sous_total + frais
    majCommande(setD, c, { frais_livraison: frais, total, acompte: Math.ceil(total * (r.acompte_pourcent || 0) / 100) })
  }
  function annuler() {
    if (confirm(`Annuler la commande ${c.reference} de ${c.nom} ?`)) statut('annulee')
  }

  return (
    <Carte className={`flex flex-col p-5 ${c.statut === 'annulee' ? 'opacity-60' : ''} ${c.statut === 'nouvelle' ? 'ring-2 ring-sable/70' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-[0.88rem] text-brun-3">
            <span className="font-cond text-[1.05rem] font-extrabold tracking-wide text-terre">{c.reference}</span>
            reçue {ilYa(c.created_at)}
            {c.demo && <span className="rounded-full bg-brun/8 px-2 py-0.5 text-[0.75rem] font-semibold text-brun-3">démo</span>}
          </p>
          <h3 className="mt-1 truncate font-display text-[1.3rem] font-extrabold text-brun">{c.nom}</h3>
          <a href={lienTel(c.telephone)} className="text-brun-2 hover:text-terre">{c.telephone}</a>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-[0.82rem] font-bold ${STATUTS[c.statut].c}`}>{STATUTS[c.statut].t}</span>
      </div>

      <div className="mt-3 flex items-start gap-2 rounded-xl bg-creme-2/70 p-3 text-[0.95rem] text-brun">
        <Icone nom={c.mode === 'retrait' ? 'sac' : 'scooter'} className="mt-0.5 h-5 w-5 shrink-0 text-terre" />
        <div className="min-w-0">
          <p className="font-semibold">{c.mode === 'retrait' ? 'Retrait' : `Livraison à ${c.zone}`}{c.creneau ? `, ${c.creneau}` : ''}</p>
          {c.adresse && (
            <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.adresse)}`} target="_blank" rel="noreferrer" className="text-brun-2 underline decoration-brun/20 underline-offset-2 hover:text-terre">{c.adresse}</a>
          )}
        </div>
      </div>

      <ul className="mt-3 space-y-1 text-[0.97rem] text-brun">
        {c.lignes.map((l, i) => (
          <li key={i} className="flex justify-between gap-3">
            <span><strong className="font-cond text-[1.1rem] font-extrabold">{l.quantite} ×</strong> {l.nom}{l.accompagnement ? <span className="text-brun-3">, {l.accompagnement.toLowerCase()}</span> : null}</span>
            <span className="shrink-0 tabular text-brun-2">{euros(l.prix * l.quantite)}</span>
          </li>
        ))}
        {c.mode === 'livraison' && (
          <li className="flex justify-between gap-3 text-brun-2">
            <span>Livraison</span>
            <button onClick={fixerFrais} className="font-semibold text-terre underline decoration-dotted underline-offset-4">
              {c.frais_livraison === null ? 'À confirmer : fixer' : euros(c.frais_livraison)}
            </button>
          </li>
        )}
      </ul>
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-brun/10 pt-3">
        <span className="font-cond text-[1.6rem] font-extrabold text-brun tabular">{euros(c.total)}</span>
        {c.acompte > 0 && (
          <span className="text-[0.9rem] text-brun-2">
            Acompte {euros(c.acompte)} {c.statut === 'nouvelle' ? 'à recevoir' : 'reçu'}, reste {euros(c.statut === 'remise' ? 0 : reste)}
          </span>
        )}
      </div>
      {c.note && <p className="mt-2 rounded-xl bg-paille/50 px-3 py-2 text-[0.95rem] italic text-brun">« {c.note} »</p>}

      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        {c.statut === 'nouvelle' && <>
          <a href={wa(messageAcompte(r, c))} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-wa px-4 py-2.5 text-[0.92rem] font-semibold text-brun"><IconeWhatsApp className="h-4 w-4" />Demander l'acompte</a>
          <button onClick={() => statut('validee')} className="inline-flex items-center gap-1.5 rounded-full bg-olive px-4 py-2.5 text-[0.92rem] font-semibold text-creme"><Icone nom="check" className="h-4 w-4" />Acompte reçu</button>
        </>}
        {c.statut === 'validee' && <>
          <button onClick={() => statut('prete')} className="inline-flex items-center gap-1.5 rounded-full bg-braise px-4 py-2.5 text-[0.92rem] font-semibold text-white"><Icone nom="marmite" className="h-4 w-4" />Commande prête</button>
          <a href={wa(messageValidee(r, c))} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[0.92rem] font-semibold text-brun ring-1 ring-brun/15"><IconeWhatsApp className="h-4 w-4 text-[#1fa855]" />Confirmer au client</a>
        </>}
        {c.statut === 'prete' && <>
          <button onClick={() => statut('remise')} className="inline-flex items-center gap-1.5 rounded-full bg-brun px-4 py-2.5 text-[0.92rem] font-semibold text-creme"><Icone nom="check" className="h-4 w-4" />Remise au client</button>
          <a href={wa(messagePrete(r, c))} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[0.92rem] font-semibold text-brun ring-1 ring-brun/15"><IconeWhatsApp className="h-4 w-4 text-[#1fa855]" />{c.mode === 'retrait' ? 'Prévenir : c\'est prêt' : 'Prévenir : en route'}</a>
        </>}
        {c.statut === 'remise' && <button onClick={() => statut('prete')} className="rounded-full px-4 py-2.5 text-[0.92rem] font-semibold text-brun-3 ring-1 ring-brun/10">Rouvrir</button>}
        {c.statut === 'annulee' && <button onClick={() => statut('nouvelle')} className="rounded-full px-4 py-2.5 text-[0.92rem] font-semibold text-brun ring-1 ring-brun/15">Rétablir</button>}
        {c.statut !== 'nouvelle' && c.statut !== 'annulee' && (
          <a href={wa(`Bonjour ${c.nom.split(' ')[0]}, `)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2.5 text-[0.92rem] font-semibold text-brun-2 hover:text-brun" aria-label={`Écrire à ${c.nom}`}><IconeWhatsApp className="h-4 w-4" />Écrire</a>
        )}
        {c.statut !== 'annulee' && c.statut !== 'remise' && <button onClick={annuler} className="ml-auto rounded-full px-3 py-2.5 text-[0.9rem] font-semibold text-brun-3 hover:text-braise">Annuler</button>}
      </div>
    </Carte>
  )
}

/* ───────────── Récapitulatif cuisine ───────────── */

export function Cuisine({ d, date }: { d: Donnees; date: string }) {
  const [avecAttente, setAvecAttente] = useState(true)
  const cmds = d.commandes.filter(c => c.date_service === date && c.statut !== 'annulee')
  const comptees = cmds.filter(c => avecAttente || c.statut !== 'nouvelle')

  const { plats, accs, boissons } = useMemo(() => {
    const plats = new Map<string, { nom: string; total: number; valides: number; parAcc: Map<string, number> }>()
    const accs = new Map<string, number>()
    const boissons = new Map<string, number>()
    for (const c of comptees) {
      for (const l of c.lignes) {
        if (estBoisson(l.categorie)) { boissons.set(l.nom, (boissons.get(l.nom) ?? 0) + l.quantite); continue }
        const p = plats.get(l.nom) ?? { nom: l.nom, total: 0, valides: 0, parAcc: new Map<string, number>() }
        p.total += l.quantite
        if (c.statut !== 'nouvelle') p.valides += l.quantite
        if (l.accompagnement) {
          p.parAcc.set(l.accompagnement, (p.parAcc.get(l.accompagnement) ?? 0) + l.quantite)
          accs.set(l.accompagnement, (accs.get(l.accompagnement) ?? 0) + l.quantite)
        }
        plats.set(l.nom, p)
      }
    }
    return { plats: [...plats.values()].sort((a, b) => b.total - a.total), accs: [...accs].sort((a, b) => b[1] - a[1]), boissons: [...boissons] }
  }, [comptees])

  const retraits = comptees.filter(c => c.mode === 'retrait').sort((a, b) => (a.creneau ?? '').localeCompare(b.creneau ?? ''))
  const parCreneau = new Map<string, Commande[]>()
  retraits.forEach(c => parCreneau.set(c.creneau ?? 'Sans créneau', [...(parCreneau.get(c.creneau ?? 'Sans créneau') ?? []), c]))
  const livraisons = comptees.filter(c => c.mode === 'livraison')
  const parZone = new Map<string, Commande[]>()
  livraisons.forEach(c => parZone.set(c.zone ?? '?', [...(parZone.get(c.zone ?? '?') ?? []), c]))
  const totalPlats = plats.reduce((s, p) => s + p.total, 0)

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <Titre sous={`${pl(comptees.length, 'commande')}, ${pl(totalPlats, 'plat')} à préparer pour ${dateLongue(date)}.`}>Récap cuisine</Titre>
        <div className="no-print mb-5 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-[0.95rem] text-brun">
            <input type="checkbox" checked={avecAttente} onChange={e => setAvecAttente(e.target.checked)} className="h-5 w-5 accent-[#5f6a31]" />
            Compter les commandes en attente d'acompte
          </label>
          <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-full bg-brun px-4 py-2.5 font-semibold text-creme"><Icone nom="imprimer" className="h-5 w-5" />Imprimer</button>
        </div>
      </div>

      {plats.length === 0 && <Carte className="p-10 text-center text-brun-2">Rien à préparer pour ce samedi pour l'instant.</Carte>}

      <div className="grid gap-4 sm:grid-cols-2">
        {plats.map(p => (
          <Carte key={p.nom} className="print-plain p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-[1.3rem] font-extrabold text-brun">{p.nom}</h3>
                {avecAttente && p.total > p.valides && <p className="text-[0.9rem] text-brun-3">{p.valides} validés, {p.total - p.valides} en attente d'acompte</p>}
              </div>
              <span className="font-cond text-[2.8rem] font-extrabold leading-none text-terre tabular">{p.total}</span>
            </div>
            {p.total > 0 && (
              <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-sable/25">
                <span className="bg-olive" style={{ width: `${(p.valides / p.total) * 100}%` }} />
              </div>
            )}
            {p.parAcc.size > 0 && (
              <ul className="mt-4 flex flex-wrap gap-2">
                {[...p.parAcc].sort((a, b) => b[1] - a[1]).map(([a, n]) => (
                  <li key={a} className="rounded-full bg-creme-2 px-3 py-1.5 text-[0.93rem] text-brun"><strong className="font-cond text-[1.05rem] font-extrabold">{n}</strong> {a.toLowerCase()}</li>
                ))}
              </ul>
            )}
          </Carte>
        ))}
      </div>

      {(accs.length > 0 || boissons.length > 0) && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {accs.length > 0 && (
            <Carte className="print-plain p-5">
              <h3 className="font-display text-[1.15rem] font-extrabold text-brun">Accompagnements</h3>
              <ul className="mt-3 space-y-1.5">{accs.map(([a, n]) => <li key={a} className="flex justify-between text-brun"><span>{a}</span><strong className="font-cond text-[1.25rem] font-extrabold tabular">{n}</strong></li>)}</ul>
            </Carte>
          )}
          {boissons.length > 0 && (
            <Carte className="print-plain p-5">
              <h3 className="font-display text-[1.15rem] font-extrabold text-brun">Boissons</h3>
              <ul className="mt-3 space-y-1.5">{boissons.map(([a, n]) => <li key={a} className="flex justify-between text-brun"><span>{a}</span><strong className="font-cond text-[1.25rem] font-extrabold tabular">{n}</strong></li>)}</ul>
            </Carte>
          )}
        </div>
      )}

      {comptees.length > 0 && (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Carte className="print-plain p-5">
            <h3 className="flex items-center gap-2 font-display text-[1.15rem] font-extrabold text-brun"><Icone nom="sac" className="h-5 w-5 text-olive" />Retraits ({retraits.length})</h3>
            {[...parCreneau].map(([cr, cs]) => (
              <div key={cr} className="mt-4">
                <p className="font-cond text-[1.1rem] font-extrabold tracking-wide text-terre">{cr}</p>
                <ul className="mt-1 space-y-1 text-[0.95rem] text-brun">
                  {cs.map(c => <li key={c.id} className="flex justify-between gap-3"><span>{c.nom} <span className="text-brun-3">{c.reference}</span></span><span className="shrink-0 text-brun-2">{c.statut === 'remise' ? 'remise' : `reste ${euros(c.total - c.acompte)}`}</span></li>)}
                </ul>
              </div>
            ))}
            {retraits.length === 0 && <p className="mt-2 text-brun-2">Aucun retrait.</p>}
          </Carte>
          <Carte className="print-plain p-5">
            <h3 className="flex items-center gap-2 font-display text-[1.15rem] font-extrabold text-brun"><Icone nom="scooter" className="h-5 w-5 text-braise" />Livraisons ({livraisons.length})</h3>
            {[...parZone].map(([z, cs]) => (
              <div key={z} className="mt-4">
                <p className="font-cond text-[1.1rem] font-extrabold tracking-wide text-terre">{z}</p>
                <ul className="mt-1 space-y-2 text-[0.95rem] text-brun">
                  {cs.map(c => (
                    <li key={c.id}>
                      <span className="font-semibold">{c.nom}</span> <span className="text-brun-3">{c.creneau}</span><br />
                      <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.adresse ?? '')}`} target="_blank" rel="noreferrer" className="text-brun-2 underline decoration-brun/20 underline-offset-2">{c.adresse}</a>
                      <a href={lienTel(c.telephone)} className="ml-2 text-brun-3">{c.telephone}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {livraisons.length === 0 && <p className="mt-2 text-brun-2">Aucune livraison.</p>}
          </Carte>
        </div>
      )}
    </div>
  )
}
