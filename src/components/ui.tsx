import { useEffect } from 'react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn } from '../lib/cn'

// ---------- Button ----------
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline' | 'dark'
type ButtonSize = 'sm' | 'md' | 'lg' | 'xl'

const BTN_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-br from-emerald-500 via-brand-600 to-brand-700 text-white shadow-lg shadow-brand-600/25 hover:shadow-brand-600/40 hover:brightness-110 active:scale-[0.98]',
  secondary:
    'bg-navy-900 text-white shadow-lg shadow-navy-900/20 hover:bg-navy-800 active:scale-[0.98]',
  outline:
    'border-2 border-brand-200 bg-white text-brand-800 hover:border-brand-400 hover:bg-brand-50 active:scale-[0.98]',
  ghost: 'text-brand-800 hover:bg-brand-50 active:scale-[0.98]',
  danger:
    'bg-gradient-to-br from-ember-500 to-ember-600 text-white shadow-lg shadow-ember-500/25 hover:brightness-110 active:scale-[0.98]',
  dark: 'bg-navy-950 text-white hover:bg-navy-900 active:scale-[0.98]',
}

const BTN_SIZES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'px-4 py-2.5 text-sm rounded-xl gap-2',
  lg: 'px-6 py-3 text-base rounded-xl gap-2.5',
  xl: 'px-7 py-4 text-lg rounded-2xl gap-3 font-bold tracking-wide',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
}

export function Button({ variant = 'primary', size = 'md', loading, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50',
        BTN_VARIANTS[variant],
        BTN_SIZES[size],
        className,
      )}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />
      )}
      {children}
    </button>
  )
}

// ---------- Card ----------
export function Card({ className, children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('rounded-2xl border border-forest-100 bg-white shadow-card', className)} {...rest}>
      {children}
    </div>
  )
}

// ---------- Badge ----------
type BadgeTone = 'success' | 'warn' | 'danger' | 'info' | 'neutral' | 'cyan' | 'navy' | 'brand'
const BADGE_TONES: Record<BadgeTone, string> = {
  success: 'bg-brand-100 text-brand-800 border-brand-200',
  warn: 'bg-sun-100 text-sun-700 border-sun-200',
  danger: 'bg-ember-100 text-ember-700 border-ember-200',
  info: 'bg-ai-50 text-ai-700 border-ai-100',
  neutral: 'bg-forest-50 text-forest-700 border-forest-100',
  cyan: 'bg-ai-100 text-ai-800 border-ai-200',
  navy: 'bg-navy-100 text-navy-800 border-navy-200',
  brand: 'bg-brand-100 text-brand-800 border-brand-200',
}

export function Badge({ tone = 'neutral', className, children }: { tone?: BadgeTone; className?: string; children: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide', BADGE_TONES[tone], className)}>
      {children}
    </span>
  )
}

// ---------- Pill ----------
export function Pill({ className, children, active, onClick }: { className?: string; children: ReactNode; active?: boolean; onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all',
        active
          ? 'border-brand-500 bg-brand-600 text-white shadow-md shadow-brand-600/25'
          : 'border-forest-200 bg-white text-forest-700 hover:border-brand-300 hover:bg-brand-50',
        className,
      )}
    >
      {children}
    </button>
  )
}

// ---------- ProgressBar ----------
export function ProgressBar({ value, tone = 'brand', className, height = 'h-2' }: { value: number; tone?: 'brand' | 'warn' | 'danger' | 'ai' | 'navy'; className?: string; height?: string }) {
  const tones = {
    brand: 'from-brand-400 to-brand-600',
    warn: 'from-sun-300 to-sun-500',
    danger: 'from-ember-400 to-ember-600',
    ai: 'from-ai-300 to-ai-500',
    navy: 'from-navy-300 to-navy-500',
  }
  return (
    <div className={cn('w-full overflow-hidden rounded-full bg-forest-100', height, className)}>
      <div
        className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-1000 ease-out', tones[tone])}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  )
}

// ---------- Skeleton ----------
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-shimmer rounded-lg bg-[linear-gradient(90deg,#e7efe9_0%,#f4f8f5_50%,#e7efe9_100%)] bg-[length:600px_100%]',
        className,
      )}
    />
  )
}

// ---------- SectionHeader ----------
export function SectionHeader({ title, sub, action }: { title: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight text-navy-950 sm:text-2xl">{title}</h2>
        {sub && <p className="mt-1 max-w-2xl text-sm text-forest-600">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

// ---------- Modal ----------
export function Modal({ open, onClose, children, wide }: { open: boolean; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-navy-950/50 backdrop-blur-sm animate-fadeIn" onClick={onClose} />
      <div
        className={cn(
          'relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-2xl animate-fadeUp sm:rounded-3xl',
          wide ? 'sm:max-w-2xl' : 'sm:max-w-lg',
        )}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 z-10 rounded-full bg-forest-100 p-2 text-forest-600 transition hover:bg-forest-200"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
        {children}
      </div>
    </div>
  )
}

// ---------- InfoRow ----------
export function InfoRow({ label, value, icon }: { label: ReactNode; value: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-forest-50 py-2.5 last:border-0">
      <span className="flex items-center gap-2 text-sm font-medium text-forest-600">
        {icon}
        {label}
      </span>
      <span className="text-right text-sm font-bold text-navy-950">{value}</span>
    </div>
  )
}
