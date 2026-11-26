import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { dateCourte, dateLongue, duree, heureFr, JOURS, pl } from '../lib/format'
import { lien } from '../lib/route'
import { heureLocale, prochainService, useMaintenant, fuseau } from '../lib/semaine'
import { RESTAURANT_SLUG, supabase } from '../lib/supabase'
import type { Commande, Plat, Restaurant } from '../lib/types'
import { champ, Icone, Logo, type NomIcone } from '../site/ui'
import { Commandes, Cuisine } from './Commandes'
import { MenuSemaine, MesPlats } from './Menu'
import { Reglages } from './Reglages'
import { Interrupteur } from './outils'

declare global { interface Window { __SN_ADMIN__?: Donnees } }
/** Développement uniquement : données injectées par les tests visuels (absent du site en ligne) */
const maquette = () => (import.meta.env.DEV ? window.__SN_ADMIN__ : undefined)

export default function Admin() {
  const [session, setSession] = useState<Session | null | undefined>(() => maquette() ? ({ user: { id: 'maquette' } } as Session) : undefined)
  useEffect(() => {
    document.title = 'Espace gérante · Saveurs Nomades'
    if (maquette()) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  if (session === undefined) return <div className="grid min-h-dvh place-items-center bg-creme text-brun-2">Chargement…</div>
  return session ? <Espace session={session} /> : <Connexion />
}

function Connexion() {
  const [email, setEmail] = useState('')
  const [mdp, setMdp] = useState('')
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)
  async function go(e: React.FormEvent) {
    e.preventDefault()
    setEnvoi(true); setErreur('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: mdp })
    setEnvoi(false)
    if (error) setErreur('E-mail ou mot de passe incorrect.')
  }
  return (
    <div className="grid min-h-dvh place-items-center bg-creme p-5">
      <form onSubmit={go} className="w-full max-w-sm rounded-[2rem] bg-[#fffdf6] p-8 shadow-[0_30px_60px_-30px_rgba(71,42,22,.6)] ring-1 ring-brun/8">
        <Logo />
        <h1 className="mt-8 font-display text-[2rem] font-black text-brun">Espace gérante</h1>
        <p className="mt-1 text-brun-2">Vos commandes du samedi, votre menu et vos réglages.</p>
        <div className="mt-6 space-y-3">
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="E-mail" autoComplete="username" required className={champ} />
          <input type="password" value={mdp} onChange={e => setMdp(e.target.value)} placeholder="Mot de passe" autoComplete="current-password" required className={champ} />
        </div>
        {erreur && <p role="alert" className="mt-4 font-medium text-braise">{erreur}</p>}
        <button disabled={envoi} className="mt-6 w-full rounded-2xl bg-brun py-4 font-semibold text-creme transition hover:bg-terre disabled:opacity-60">{envoi ? 'Connexion…' : 'Se connecter'}</button>
        <a {...lien('/')} className="mt-5 block text-center text-brun-3 hover:text-brun">Retour au site</a>
      </form>
    </div>
  )
}

export type Envie = { plat_id: string; demo: boolean }
export type Donnees = { r: Restaurant; plats: Plat[]; commandes: Commande[]; envies: Envie[] }
type Onglet = 'commandes' | 'cuisine' | 'menu' | 'plats' | 'reglages'

/** Petit « ding » quand une commande arrive */
function sonner() {
  try {
    const ctx = new AudioContext()
    ;[880, 1320].forEach((f, i) => {
      const o = ctx.createOscillator(); const g = ctx.createGain()
      o.frequency.value = f; o.type = 'sine'
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.16)
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + i * 0.16 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.16 + 0.35)
      o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + i * 0.16); o.stop(ctx.currentTime + i * 0.16 + 0.4)
    })
  } catch { /* son indisponible */ }
}

function Espace({ session }: { session: Session }) {
  const [d, setD] = useState<Donnees | null>(null)
  const [refuse, setRefuse] = useState(false)
  const [onglet, setOnglet] = useState<Onglet>('commandes')
  const [dateChoisie, setDateChoisie] = useState<string | null>(null)
  const [alerte, setAlerte] = useState<string | null>(null)
  const rid = useRef<string | null>(null)
  const decalage = useRef(0)
  // Les commandes de démonstration suivent toujours le prochain samedi, même des semaines après leur création
  const ajuster = useCallback((c: Commande): Commande => {
    if (!c.demo || !decalage.current) return c
    const j = (iso: string) => new Date(new Date(iso).getTime() + decalage.current * 86_400_000)
    return { ...c, date_service: j(c.date_service + 'T12:00:00Z').toISOString().slice(0, 10), created_at: j(c.created_at).toISOString(), updated_at: j(c.updated_at).toISOString() }
  }, [])

  const charger = useCallback(async () => {
    const m = maquette()
    if (m) { setD(m); return }
    if (!rid.current) {
      const { data: liens } = await supabase.from('resto_admins').select('restaurant_id').eq('user_id', session.user.id)
      const ids = (liens ?? []).map(l => l.restaurant_id as string)
      const { data: resto } = ids.length
        ? await supabase.from('resto_restaurants').select('*').eq('slug', RESTAURANT_SLUG).in('id', ids).maybeSingle()
        : { data: null }
      if (!resto) { setRefuse(true); return }
      rid.current = resto.id
    }
    const id = rid.current!
    const [r, p, c, e] = await Promise.all([
      supabase.from('resto_restaurants').select('*').eq('id', id).single(),
      supabase.from('resto_plats').select('*').eq('restaurant_id', id).order('ordre'),
      supabase.from('resto_commandes').select('*').eq('restaurant_id', id).order('created_at', { ascending: false }).limit(1000),
      supabase.from('resto_reclamations').select('plat_id, demo').eq('restaurant_id', id).limit(5000),
    ])
    if (r.data) {
      const resto = r.data as Restaurant
      const brutes = (c.data ?? []) as Commande[]
      const demos = brutes.filter(k => k.demo).map(k => k.date_service).sort()
      const derniere = demos[demos.length - 1]
      const prochain = prochainService(resto.config ?? {}, new Date()).date
      decalage.current = derniere && derniere < prochain
        ? Math.round((Date.parse(prochain) - Date.parse(derniere)) / 86_400_000)
        : 0
      setD({ r: { ...resto, config: resto.config ?? {} }, plats: (p.data ?? []) as Plat[], commandes: brutes.map(ajuster), envies: (e.data ?? []) as Envie[] })
    }
  }, [session.user.id, ajuster])

  useEffect(() => { charger() }, [charger])

  // Commandes en temps réel
  useEffect(() => {
    if (!d) return
    const canal = supabase.channel(`commandes-${d.r.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'resto_commandes', filter: `restaurant_id=eq.${d.r.id}` }, payload => {
        if (payload.eventType === 'INSERT') {
          const c = payload.new as Commande
          setD(x => x && !x.commandes.some(k => k.id === c.id) ? { ...x, commandes: [c, ...x.commandes] } : x)
          setAlerte(`Nouvelle commande ${c.reference} : ${c.nom}`)
          sonner()
        } else if (payload.eventType === 'UPDATE') {
          const c = ajuster(payload.new as Commande)
          setD(x => x ? { ...x, commandes: x.commandes.map(k => k.id === c.id ? c : k) } : x)
        } else if (payload.eventType === 'DELETE') {
          const id = (payload.old as { id: string }).id
          setD(x => x ? { ...x, commandes: x.commandes.filter(k => k.id !== id) } : x)
        }
      })
      .subscribe()
    return () => { supabase.removeChannel(canal) }
  }, [d?.r.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!alerte) return
    const ancien = document.title
    document.title = `(1) ${alerte}`
    const t = setTimeout(() => { setAlerte(null); document.title = ancien }, 6000)
    return () => { clearTimeout(t); document.title = ancien }
  }, [alerte])

  const maintenant = useMaintenant(30_000)
  const cfg = d?.r.config ?? {}
  const service = prochainService(cfg, maintenant)

  // Samedis proposés : celui qui prend les commandes + tous ceux qui ont des commandes
  const dates = useMemo(() => {
    const s = new Set<string>([service.date, ...(d?.commandes ?? []).map(c => c.date_service)])
    return [...s].sort().reverse()
  }, [d?.commandes, service.date])
  const dateParDefaut = useMemo(() => {
    if (!d) return service.date
    const auj = heureLocale(maintenant, fuseau(cfg)).iso
    const aVenir = [...new Set(d.commandes.filter(c => c.statut !== 'annulee' && c.date_service >= auj).map(c => c.date_service))].sort()
    return aVenir[0] ?? service.date
  }, [d, service.date]) // eslint-disable-line react-hooks/exhaustive-deps
  const date = dateChoisie ?? dateParDefaut

  if (refuse) return (
    <div className="grid min-h-dvh place-items-center bg-creme p-6 text-center">
      <div>
        <p className="text-brun">Ce compte n'est pas relié à Saveurs Nomades.</p>
        <button onClick={() => supabase.auth.signOut()} className="mt-4 font-semibold text-terre underline">Se déconnecter</button>
      </div>
    </div>
  )
  if (!d) return <div className="grid min-h-dvh place-items-center bg-creme text-brun-2">Chargement de vos commandes…</div>

  const ouvert = cfg.commandes_ouvertes !== false
  const nbNouvelles = d.commandes.filter(c => c.statut === 'nouvelle' && c.date_service >= heureLocale(maintenant, fuseau(cfg)).iso).length
  const onglets: { id: Onglet; t: string; i: NomIcone; n?: number }[] = [
    { id: 'commandes', t: 'Commandes', i: 'liste', n: nbNouvelles },
    { id: 'cuisine', t: 'Cuisine', i: 'marmite' },
    { id: 'menu', t: 'Menu de la semaine', i: 'carte' },
    { id: 'plats', t: 'Mes plats', i: 'cuillere' },
    { id: 'reglages', t: 'Réglages', i: 'reglages' },
  ]

  async function basculerCommandes(v: boolean) {
    const config = { ...d!.r.config, commandes_ouvertes: v }
    setD(x => x ? { ...x, r: { ...x.r, config } } : x)
    await supabase.from('resto_restaurants').update({ config }).eq('id', d!.r.id)
  }

  return (
    <div className="min-h-dvh bg-creme pb-20">
      <header className="no-print bg-brun text-creme">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <Logo clair petit />
            <span className="hidden rounded-full bg-creme/10 px-3 py-1 text-[0.85rem] text-creme/80 sm:inline">Espace gérante</span>
          </div>
          <div className="flex items-center gap-2 text-[0.92rem]">
            <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-full px-3 py-2 text-creme/80 hover:bg-creme/10 hover:text-creme"><Icone nom="oeil" className="h-5 w-5" /><span className="hidden sm:inline">Voir le site</span></a>
            <button onClick={() => supabase.auth.signOut()} className="flex items-center gap-1.5 rounded-full px-3 py-2 text-creme/80 hover:bg-creme/10 hover:text-creme"><Icone nom="deconnexion" className="h-5 w-5" /><span className="hidden sm:inline">Déconnexion</span></button>
          </div>
        </div>
        <div className="mx-auto max-w-5xl px-5 pb-4">
          <div className={`flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between ${ouvert ? 'bg-olive/90' : 'bg-braise/90'}`}>
            <p className="text-[0.98rem] leading-snug">
              {ouvert
                ? <>Le site prend les commandes pour <strong className="font-semibold">{dateLongue(service.date)}</strong>, jusqu'au {JOURS[cfg.jour_limite ?? 5]} {heureFr(cfg.heure_limite || '12:00')} <span className="text-creme/75">(encore {duree(service.limite.getTime() - maintenant.getTime())})</span>.</>
                : <>Les commandes sont <strong className="font-semibold">fermées</strong> sur le site. Les clients voient un message de pause.</>}
            </p>
            <label className="flex shrink-0 items-center gap-3 text-[0.95rem] font-semibold">
              Prendre des commandes
              <Interrupteur actif={ouvert} onClick={() => basculerCommandes(!ouvert)} label="Prendre des commandes" clair />
            </label>
          </div>
        </div>
        <nav className="no-scrollbar mx-auto flex max-w-5xl gap-1 overflow-x-auto px-3" aria-label="Sections">
          {onglets.map(o => (
            <button key={o.id} onClick={() => setOnglet(o.id)} aria-current={onglet === o.id ? 'page' : undefined}
              className={`relative flex shrink-0 items-center gap-2 rounded-t-2xl px-4 py-3 text-[0.95rem] font-semibold transition ${onglet === o.id ? 'bg-creme text-brun' : 'text-creme/70 hover:text-creme'}`}>
              <Icone nom={o.i} className="h-5 w-5" />{o.t}
              {!!o.n && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-braise px-1 font-cond text-[0.8rem] font-extrabold text-white">{o.n}</span>}
            </button>
          ))}
        </nav>
      </header>

      {alerte && (
        <div className="no-print fixed inset-x-0 top-3 z-50 flex justify-center px-4">
          <button onClick={() => { setOnglet('commandes'); setAlerte(null) }} className="glisse flex items-center gap-3 rounded-full bg-braise px-5 py-3 font-semibold text-white shadow-2xl">
            <Icone nom="cloche" className="h-5 w-5" />{alerte}
          </button>
        </div>
      )}

      <main className="mx-auto max-w-5xl px-5 pt-7">
        {(onglet === 'commandes' || onglet === 'cuisine') && (
          <div className="no-print mb-6 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-brun-3">Samedi :</span>
            {dates.map(x => {
              const n = d.commandes.filter(c => c.date_service === x && c.statut !== 'annulee').length
              return (
                <button key={x} onClick={() => setDateChoisie(x)}
                  className={`rounded-full px-4 py-2 text-[0.93rem] font-semibold transition ${x === date ? 'bg-brun text-creme' : 'bg-white text-brun ring-1 ring-brun/10 hover:ring-brun/30'}`}>
                  {dateCourte(x)} <span className={x === date ? 'text-sable-clair' : 'text-brun-3'}>({n})</span>
                </button>
              )
            })}
          </div>
        )}
        {onglet === 'commandes' && <Commandes d={d} date={date} setD={setD} />}
        {onglet === 'cuisine' && <Cuisine d={d} date={date} />}
        {onglet === 'menu' && <MenuSemaine d={d} setD={setD} date={service.date} />}
        {onglet === 'plats' && <MesPlats d={d} setD={setD} recharger={charger} />}
        {onglet === 'reglages' && <Reglages d={d} setD={setD} />}
      </main>
      <p className="no-print mt-12 text-center text-[0.88rem] text-brun-3">{pl(d.commandes.filter(c => c.demo).length, 'commande')} de démonstration affichée{d.commandes.filter(c => c.demo).length > 1 ? 's' : ''}. Vous pouvez les supprimer dans Réglages.</p>
    </div>
  )
}
