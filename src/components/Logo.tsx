import { cn } from '../lib/cn'

export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={cn('relative inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-navy-950 shadow-md shadow-brand-700/30', className)}>
      <svg viewBox="0 0 64 64" className="h-full w-full">
        <path
          d="M32 14c-10 0-16 6-16 16s6 16 16 16c4 0 7-1 9-3l-6-5 9-2-2-9-5 5c1-8-1-18-5-18z"
          fill="#fff"
          opacity="0.95"
        />
        <path d="M12 36h40" stroke="#22d3ee" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="6 7" />
      </svg>
    </span>
  )
}

export function Wordmark({ dark }: { dark?: boolean }) {
  return (
    <span className={cn('font-display text-lg font-extrabold tracking-tight', dark ? 'text-white' : 'text-navy-950')}>
      RYTHU<span className="text-brand-500">MITRA</span>
    </span>
  )
}
