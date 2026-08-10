import type { AttentionPoint } from '../types'
import { cn } from '../lib/cn'

export function AttentionOverlay({
  image,
  points,
  className,
}: {
  image: string
  points: AttentionPoint[]
  className?: string
}) {
  return (
    <div className={cn('relative overflow-hidden rounded-2xl border border-forest-100', className)}>
      <img src={image} alt="Scanned leaf with AI attention overlay" className="h-full w-full object-cover" />
      {/* subtle scan grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(rgba(6,182,212,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(6,182,212,0.5) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />
      {points.map((p, i) => (
        <div
          key={i}
          className="pointer-events-none absolute rounded-full animate-pulseGlow"
          style={{
            left: `${p.x * 100}%`,
            top: `${p.y * 100}%`,
            width: `${p.r * 220}%`,
            height: `${p.r * 220}%`,
            transform: 'translate(-50%, -50%)',
            background: `radial-gradient(circle, rgba(34,211,238,${0.25 + p.intensity * 0.45}) 0%, rgba(34,211,238,${0.08 + p.intensity * 0.15}) 45%, transparent 70%)`,
            animationDelay: `${i * 0.22}s`,
          }}
        />
      ))}
      {/* marker dots */}
      {points.map((p, i) => (
        <span
          key={`m${i}`}
          className="pointer-events-none absolute h-2.5 w-2.5 rounded-full border border-white bg-ai-400 shadow-[0_0_10px_rgba(34,211,238,0.9)]"
          style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, transform: 'translate(-50%, -50%)' }}
        />
      ))}
      <span className="absolute left-3 top-3 rounded-md bg-navy-950/70 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-ai-200 backdrop-blur">
        AI attention
      </span>
    </div>
  )
}
