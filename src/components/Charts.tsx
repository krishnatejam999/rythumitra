import { useId } from 'react'
import { cn } from '../lib/cn'

// ---------- Semicircle Gauge ----------
export function Gauge({
  value,
  size = 180,
  label,
  sublabel,
  tone,
}: {
  value: number
  size?: number
  label?: string
  sublabel?: string
  tone?: 'brand' | 'danger' | 'warn'
}) {
  const gradId = useId().replace(/:/g, '')
  const stroke = 14
  const r = (size - stroke) / 2
  const arcLen = Math.PI * r
  const pct = Math.min(100, Math.max(0, value))
  const fill = (arcLen * pct) / 100
  const colors = {
    brand: ['#5cb584', '#0b2319'],
    danger: ['#f87171', '#b91c1c'],
    warn: ['#fcd34d', '#b45309'],
  }
  const [c1, c2] = colors[tone ?? (pct >= 75 ? 'brand' : pct >= 45 ? 'warn' : 'danger')]

  return (
    <div className="relative inline-flex flex-col items-center" style={{ width: size }}>
      <svg width={size} height={size / 2 + 14} viewBox={`0 0 ${size} ${size / 2 + 14}`}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={c1} />
            <stop offset="100%" stopColor={c2} />
          </linearGradient>
        </defs>
        <path
          d={`M ${stroke / 2} ${size / 2} A ${r} ${r} 0 0 1 ${size - stroke / 2} ${size / 2}`}
          fill="none"
          stroke="#e7efe9"
          strokeWidth={stroke}
          strokeLinecap="round"
        />
        <path
          d={`M ${stroke / 2} ${size / 2} A ${r} ${r} 0 0 1 ${size - stroke / 2} ${size / 2}`}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${fill} ${arcLen}`}
          style={{ transition: 'stroke-dasharray 1.2s cubic-bezier(0.22,1,0.36,1)' }}
        />
      </svg>
      <div className="absolute left-0 right-0 bottom-0 text-center">
        <div className="font-display text-4xl font-extrabold tracking-tight text-navy-950">{label ?? pct}</div>
        {sublabel && <div className="text-xs font-medium text-forest-500">{sublabel}</div>}
      </div>
    </div>
  )
}

// ---------- Horizontal bar list ----------
export function HBarList({
  items,
  toneFor,
}: {
  items: { label: string; value: number; note?: string }[]
  toneFor?: (value: number) => 'brand' | 'warn' | 'danger' | 'ai' | 'navy'
}) {
  return (
    <div className="space-y-3">
      {items.map((item, i) => {
        const tone = toneFor?.(item.value) ?? 'brand'
        const toneCls = {
          brand: 'from-brand-400 to-brand-600',
          warn: 'from-sun-300 to-sun-500',
          danger: 'from-ember-400 to-ember-600',
          ai: 'from-ai-300 to-ai-500',
          navy: 'from-navy-300 to-navy-500',
        }[tone]
        return (
          <div key={i}>
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <span className="truncate text-sm font-medium text-navy-900">{item.label}</span>
              <span className="flex shrink-0 items-baseline gap-1.5">
                {item.note && <span className="text-[11px] text-forest-500">{item.note}</span>}
                <span className="font-display text-sm font-bold text-navy-950">{Math.round(item.value)}</span>
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-forest-100">
              <div
                className={cn('h-full rounded-full bg-gradient-to-r', toneCls)}
                style={{
                  width: `${Math.min(100, item.value)}%`,
                  animation: `growBar 0.9s cubic-bezier(0.22,1,0.36,1) ${i * 90}ms both`,
                  transformOrigin: 'left',
                }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ---------- 7-day vertical bars ----------
export function SevenDayBars({
  days,
  max = 100,
  unit = '%',
  valueSuffix = '',
  colorFor,
  highlight,
}: {
  days: { label: string; value: number; sub?: string }[]
  max?: number
  unit?: string
  valueSuffix?: string
  colorFor?: (value: number) => string
  highlight?: number
}) {
  return (
    <div className="flex items-end justify-between gap-1.5 sm:gap-3">
      {days.map((d, i) => {
        const h = Math.max(4, (d.value / max) * 100)
        const color = colorFor ? colorFor(d.value) : 'bg-gradient-to-t from-brand-500 to-brand-300'
        const isHl = highlight === i
        return (
          <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
            <div className="flex h-28 w-full items-end sm:h-36">
              <div
                className={cn('w-full rounded-t-lg', color, isHl && 'ring-2 ring-navy-800 ring-offset-1')}
                style={{ height: `${h}%`, animation: `growBar 0.8s cubic-bezier(0.22,1,0.36,1) ${i * 90}ms both`, transformOrigin: 'bottom' }}
                title={`${d.label}: ${d.value}${unit}`}
              />
            </div>
            <span className="text-[10px] font-bold text-navy-900 sm:text-xs">{d.value}{unit}{valueSuffix}</span>
            <span className="text-center text-[9px] leading-tight text-forest-500 sm:text-[11px]">{d.label}</span>
            {d.sub && <span className="-mt-1 text-center text-[8px] text-forest-400">{d.sub}</span>}
          </div>
        )
      })}
    </div>
  )
}

// ---------- Mini horizontal spark bars ----------
export function MiniBars({ values, max = 100, tone = 'bg-brand-400' }: { values: number[]; max?: number; tone?: string }) {
  return (
    <div className="flex h-12 items-end gap-1">
      {values.map((v, i) => (
        <div
          key={i}
          className={cn('w-full rounded-t-sm', tone)}
          style={{ height: `${Math.max(6, (v / max) * 100)}%`, animation: `growBar 0.7s ease-out ${i * 70}ms both`, transformOrigin: 'bottom' }}
        />
      ))}
    </div>
  )
}
