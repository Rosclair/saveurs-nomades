import type { ReactNode } from 'react'

export function Interrupteur({ actif, onClick, label, clair = false, petit = false }: { actif: boolean; onClick: () => void; label: string; clair?: boolean; petit?: boolean }) {
  const t = petit ? 'h-7 w-12' : 'h-8 w-14'
  const rond = petit ? 'h-5 w-5' : 'h-6 w-6'
  const pos = petit ? (actif ? 'left-6' : 'left-1') : (actif ? 'left-7' : 'left-1')
  return (
    <button type="button" role="switch" aria-checked={actif} aria-label={label} onClick={onClick}
      className={`relative ${t} shrink-0 rounded-full transition ${actif ? (clair ? 'bg-creme/90' : 'bg-olive') : (clair ? 'bg-creme/25' : 'bg-brun/15')}`}>
      <span className={`absolute top-1 ${rond} rounded-full shadow transition-all ${pos} ${actif && clair ? 'bg-olive' : 'bg-white'}`} />
    </button>
  )
}

export function Carte({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[1.4rem] bg-[#fffdf6] ring-1 ring-brun/8 shadow-[0_18px_40px_-34px_rgba(71,42,22,.7)] ${className}`}>{children}</div>
}

export function Titre({ children, sous }: { children: ReactNode; sous?: ReactNode }) {
  return (
    <div className="mb-5">
      <h1 className="font-display text-[1.9rem] font-black leading-tight tracking-tight text-brun md:text-[2.3rem]">{children}</h1>
      {sous && <p className="mt-1 text-brun-2">{sous}</p>}
    </div>
  )
}

/** Compresse une photo prise au téléphone avant l'envoi (WebP, 1000 px max) */
export async function compresser(f: File): Promise<Blob> {
  const img = await createImageBitmap(f)
  const l = Math.min(1000, img.width)
  const h = Math.round(img.height * (l / img.width))
  const c = document.createElement('canvas')
  c.width = l; c.height = h
  c.getContext('2d')!.drawImage(img, 0, 0, l, h)
  return new Promise((ok, ko) => c.toBlob(b => b ? ok(b) : ko(new Error('compression')), 'image/webp', 0.8))
}
