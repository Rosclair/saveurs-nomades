import { useState } from 'react'
import { fermerInstallation, installer, useInstallation } from '../lib/installation'
import { Icone } from './ui'

/* Bannière « Installer l'application » : reste affichée tant que le visiteur
   ne l'a pas fermée (choix gardé sur le téléphone) ou n'a pas installé le site. */
export function BanniereInstallation({ auDessusDuPanier = false }: { auDessusDuPanier?: boolean }) {
  const etat = useInstallation()
  const [aide, setAide] = useState(false)
  if (!etat.visible) return null

  const agir = async () => {
    const ouverte = await installer()
    if (!ouverte) setAide((a) => !a)
  }

  return (
    <>
      {/* réserve la place en bas de page pour que la bannière ne cache pas le pied de page */}
      <div aria-hidden="true" className="h-28 sm:hidden" />
      <aside
        aria-label="Installer l'application Saveurs Nomades"
        className={`glisse fixed inset-x-3 z-40 sm:inset-x-auto sm:left-6 sm:w-[25rem] ${auDessusDuPanier ? 'bottom-[6.6rem] sm:bottom-6' : 'bottom-3 sm:bottom-6'}`}
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="rounded-[1.4rem] bg-creme p-3 pr-2 shadow-[0_18px_44px_-16px_rgba(71,42,22,.75)] ring-1 ring-brun/12">
          <div className="flex items-center gap-3">
            <img src="/img/icone-192.png" alt="" width={52} height={52} className="h-[3.25rem] w-[3.25rem] shrink-0 rounded-[0.9rem] shadow-sm ring-1 ring-brun/10" />
            <div className="min-w-0 flex-1">
              <p className="font-display text-[0.98rem] font-bold leading-tight text-brun">Saveurs Nomades sur votre téléphone</p>
              <p className="mt-0.5 text-[0.86rem] leading-snug text-brun-2">Le menu du samedi en un geste, sans chercher le lien.</p>
            </div>
            <button
              onClick={fermerInstallation}
              aria-label="Fermer et ne plus proposer l'installation"
              className="-mt-1.5 grid h-9 w-9 shrink-0 place-items-center self-start rounded-full text-brun-3 transition hover:bg-creme-2 hover:text-brun"
            >
              <Icone nom="croix" className="h-[1.1rem] w-[1.1rem]" />
            </button>
          </div>

          {aide && (
            <ol className="mt-3 space-y-2 rounded-2xl bg-creme-2 px-4 py-3 text-[0.92rem] text-brun">
              {etat.ios ? <>
                <li className="flex items-center gap-2"><span className="font-cond font-extrabold text-terre">1</span> Touchez <Icone nom="partage-ios" className="h-5 w-5 text-[#0a84ff]" /> <span>en bas de l'écran</span></li>
                <li className="flex items-center gap-2"><span className="font-cond font-extrabold text-terre">2</span> Choisissez « Sur l'écran d'accueil »</li>
                <li className="flex items-center gap-2"><span className="font-cond font-extrabold text-terre">3</span> Touchez « Ajouter »</li>
              </> : <>
                <li className="flex items-center gap-2"><span className="font-cond font-extrabold text-terre">1</span> Touchez <Icone nom="points" className="h-5 w-5" /> <span>en haut du navigateur</span></li>
                <li className="flex items-center gap-2"><span className="font-cond font-extrabold text-terre">2</span> Choisissez « Installer l'application » ou « Ajouter à l'écran d'accueil »</li>
              </>}
            </ol>
          )}

          <button
            onClick={agir}
            className="mt-3 mr-1 flex w-[calc(100%-0.25rem)] items-center justify-center gap-2 rounded-2xl bg-brun px-5 py-3 font-semibold text-creme transition hover:bg-terre"
          >
            <Icone nom="installer" className="h-5 w-5" />
            {etat.direct ? "Installer l'application" : aide ? 'Masquer les étapes' : "Installer l'application"}
          </button>
        </div>
      </aside>
    </>
  )
}
