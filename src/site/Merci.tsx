import { useEffect, useMemo } from 'react'
import { lireDerniere, type DerniereCommande } from '../lib/client'
import { useDonnees } from '../lib/donnees'
import { dateLongue, euros, heureFr } from '../lib/format'
import { lien, naviguer } from '../lib/route'
import { fuseau, instant } from '../lib/semaine'
import type { Restaurant } from '../lib/types'
import { villeRetrait } from '../lib/whatsapp'
import { Icone, IconeWhatsApp, Logo } from './ui'

const enUTC = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

/** Petit fichier agenda pour ne pas oublier le retrait (ou la livraison) */
function lienAgenda(d: DerniereCommande, r: Restaurant) {
  const tz = fuseau(r.config)
  const m = d.creneau?.match(/(\d{1,2})h(\d{2})?\D+(\d{1,2})h(\d{2})?/)
  const debut = m ? `${m[1]}:${m[2] ?? '00'}` : (r.config.retrait_des || '13:00')
  const fin = m ? `${m[3]}:${m[4] ?? '00'}` : `${String(Number(debut.split(':')[0]) + 1).padStart(2, '0')}:00`
  const titre = d.mode === 'retrait' ? `Saveurs Nomades : retrait de la commande ${d.reference}` : `Saveurs Nomades : livraison de la commande ${d.reference}`
  const lieu = d.mode === 'retrait' ? (r.config.adresse_retrait || villeRetrait(r.config)) : (d.adresse || '')
  const contenu = d.lignes.map(l => `${l.quantite} x ${l.nom}${l.accompagnement ? ` (${l.accompagnement})` : ''}`).join('\\n')
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Saveurs Nomades//Commande//FR', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:${d.reference}-${d.date_service}@saveurs-nomades`,
    `DTSTAMP:${enUTC(new Date())}`,
    `DTSTART:${enUTC(instant(d.date_service, debut, tz))}`,
    `DTEND:${enUTC(instant(d.date_service, fin, tz))}`,
    `SUMMARY:${titre}`,
    `LOCATION:${lieu.replace(/,/g, '\\,')}`,
    `DESCRIPTION:${contenu}\\nTotal : ${euros(d.total)}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`
}

export default function Merci() {
  const d = useMemo(() => lireDerniere(), [])
  const { donnees } = useDonnees()
  useEffect(() => { if (!d) naviguer('/', { remplacer: true }) }, [d])
  if (!d) return null
  const r = donnees?.restaurant
  const reste = d.total - d.acompte
  return (
    <div className="min-h-dvh pb-16">
      <header className="border-b border-brun/10">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-center px-5">
          <a {...lien('/')} aria-label="Accueil"><Logo petit /></a>
        </div>
      </header>
      <main className="mx-auto max-w-xl px-5 pt-10 text-center">
        <span className="sortie mx-auto grid h-20 w-20 place-items-center rounded-full bg-olive text-creme shadow-[0_16px_30px_-16px_rgba(95,106,49,.9)]">
          <Icone nom="check" className="h-10 w-10" />
        </span>
        <h1 className="mt-6 font-display text-[2.2rem] font-black leading-tight tracking-tight text-brun">Commande <span className="whitespace-nowrap">{d.reference}</span> prête&nbsp;!</h1>
        <p className="mx-auto mt-3 max-w-md text-[1.08rem] leading-relaxed text-brun-2">
          Dernière étape : envoyez le message sur WhatsApp. Saveurs Nomades vous confirme la commande{d.acompte > 0 ? ' et vous indique comment régler l\'acompte' : ''}.
        </p>
        <a href={d.url} className="mt-7 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-wa py-4 text-[1.05rem] font-semibold text-brun shadow-[0_14px_28px_-16px_rgba(37,211,102,.9)]">
          <IconeWhatsApp className="h-5 w-5" />Ouvrir WhatsApp et envoyer
        </a>
        <p className="mt-2 text-[0.9rem] text-brun-3">Si WhatsApp ne s'est pas ouvert tout seul, touchez ce bouton.</p>

        <div className="mt-10 rounded-[1.6rem] bg-[#fffdf6] p-6 text-left ring-1 ring-brun/8">
          <p className="font-display text-[1.3rem] font-extrabold text-brun first-letter:uppercase">{dateLongue(d.date_service)}</p>
          <p className="mt-1 flex items-start gap-2 text-brun-2">
            <Icone nom={d.mode === 'retrait' ? 'sac' : 'scooter'} className="mt-0.5 h-5 w-5 shrink-0 text-terre" />
            {d.mode === 'retrait'
              ? <span>Retrait à {r ? villeRetrait(r.config) : 'Éragny'}{d.creneau ? `, ${d.creneau}` : r ? ` dès ${heureFr(r.config.retrait_des || '13:00')}` : ''}</span>
              : <span>Livraison à {d.zone}{d.creneau ? `, ${d.creneau}` : ''}<br />{d.adresse}</span>}
          </p>
          <ul className="mt-5 space-y-2 border-t border-brun/10 pt-4">
            {d.lignes.map((l, i) => (
              <li key={i} className="flex justify-between gap-4 text-brun">
                <span>{l.quantite} × {l.nom}{l.accompagnement ? <span className="text-brun-3">, {l.accompagnement.toLowerCase()}</span> : null}</span>
                <span className="shrink-0 tabular">{euros(l.prix * l.quantite)}</span>
              </li>
            ))}
            {d.mode === 'livraison' && <li className="flex justify-between text-brun-2"><span>Livraison</span><span>{d.frais_livraison === null ? 'à confirmer' : euros(d.frais_livraison)}</span></li>}
          </ul>
          <div className="mt-4 flex items-baseline justify-between border-t border-brun/10 pt-4">
            <span className="font-semibold text-brun">Total</span>
            <span className="font-cond text-[1.8rem] font-extrabold text-terre tabular">{euros(d.total)}</span>
          </div>
          {d.acompte > 0 && (
            <p className="mt-2 rounded-xl bg-creme-2 p-3 text-[0.95rem] text-brun-2">
              Acompte pour valider : <strong className="text-brun">{euros(d.acompte)}</strong>. Le reste ({euros(reste)}) se règle {d.mode === 'retrait' ? 'au retrait' : 'à la livraison'}.
            </p>
          )}
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {r && (
            <a href={lienAgenda(d, r)} download={`saveurs-nomades-${d.reference}.ics`}
              className="flex items-center justify-center gap-2 rounded-2xl bg-brun py-3.5 font-semibold text-creme transition hover:bg-terre">
              <Icone nom="calendrier" className="h-5 w-5" />Ajouter à mon agenda
            </a>
          )}
          <a {...lien('/')} className="flex items-center justify-center gap-2 rounded-2xl py-3.5 font-semibold text-brun ring-1 ring-brun/20 transition hover:bg-white/60">
            Retour au menu
          </a>
        </div>
      </main>
    </div>
  )
}
