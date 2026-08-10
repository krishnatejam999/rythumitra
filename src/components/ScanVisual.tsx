import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { cn } from '../lib/cn'
import { ScanLine } from 'lucide-react'

export function ScanVisual({
  image,
  active = true,
  label,
  heightClass = 'h-64 sm:h-72',
  overlay,
}: {
  image?: string
  active?: boolean
  label?: ReactNode
  heightClass?: string
  overlay?: ReactNode
}) {
  const [showImage, setShowImage] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setShowImage(!!image), 120)
    return () => clearTimeout(t)
  }, [image])

  return (
    <div className={cn('relative w-full overflow-hidden rounded-2xl border border-forest-100 bg-forest-900', heightClass)}>
      {/* backdrop */}
      <div className="absolute inset-0">
        <div className="absolute -left-10 -top-10 h-48 w-48 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="absolute -bottom-12 -right-8 h-56 w-56 rounded-full bg-ai-500/15 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.35) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
      </div>

      {/* leaf image */}
      {showImage && image && (
        <img src={image} alt="Crop leaf being scanned" className="absolute inset-0 h-full w-full object-cover" />
      )}

      {/* scan line */}
      <div className={cn('pointer-events-none absolute inset-x-0 z-10', active ? 'animate-scan' : 'opacity-40')}>
        <div className="relative h-[3px] bg-gradient-to-r from-transparent via-ai-400 to-transparent shadow-[0_0_18px_2px_rgba(34,211,238,0.7)]">
          <span className="absolute -top-1 left-1/2 h-5 w-5 -translate-x-1/2 rounded-full bg-ai-400/90 blur-[6px]" />
        </div>
      </div>

      {/* corner brackets */}
      {['left-3 top-3 border-l-2 border-t-2', 'right-3 top-3 border-r-2 border-t-2', 'left-3 bottom-3 border-l-2 border-b-2', 'right-3 bottom-3 border-r-2 border-b-2'].map(
        (pos) => (
          <span key={pos} className={cn('absolute h-5 w-5 rounded-[3px] border-ai-300/80', pos)} />
        ),
      )}

      {/* label */}
      {label && (
        <div className="absolute bottom-4 left-1/2 z-20 flex w-max max-w-[90%] -translate-x-1/2 items-center gap-2 rounded-full border border-white/20 bg-navy-950/70 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur">
          <ScanLine className="h-3.5 w-3.5 text-ai-300" />
          {label}
        </div>
      )}

      {overlay}
    </div>
  )
}
