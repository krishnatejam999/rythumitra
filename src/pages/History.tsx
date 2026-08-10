import { useState } from 'react'
import { ChevronDown, History as HistoryIcon, Leaf, ScanLine, Sprout } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n } from '../i18n'
import { Badge, Card, SectionHeader } from '../components/ui'
import { cn } from '../lib/cn'

const EVENT_ICON: Record<string, string> = {
  farm: '🌱',
  scan: '📷',
  risk: '⚠️',
  irrigation: '💧',
  weather: '🌦️',
  health: '❤️',
  system: '🔧',
}

export function HistoryPage() {
  const { t } = useI18n()
  const { farm } = useApp()
  const [openScan, setOpenScan] = useState<string | null>(null)

  return (
    <div className="animate-fadeUp">
      <SectionHeader title={t('hist.title')} sub={t('hist.sub')} />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* timeline */}
        <Card className="p-6">
          <p className="mb-5 flex items-center gap-2 font-display text-base font-extrabold text-navy-950">
            <HistoryIcon className="h-4.5 w-4.5 text-brand-600" />
            {t('hist.timeline')}
          </p>
          <div className="relative space-y-0">
            {farm.events.map((e, i) => {
              const isLast = i === farm.events.length - 1
              return (
                <div key={e.id} className="relative flex gap-4 pb-6 last:pb-0">
                  {!isLast && <span className="absolute left-[17px] top-10 h-full w-0.5 bg-gradient-to-b from-brand-200 to-forest-100" />}
                  <span className="z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-brand-100 bg-white text-base shadow-sm">
                    {EVENT_ICON[e.type] ?? '📌'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-700">
                        {t('hist.day')} {e.day}
                      </span>
                      <h4 className="text-sm font-extrabold text-navy-950">{e.title}</h4>
                    </div>
                    <p className="mt-1 text-sm font-medium leading-relaxed text-forest-600">{e.description}</p>
                  </div>
                </div>
              )
            })}
            {/* today */}
            <div className="relative mt-4 flex gap-4 rounded-2xl border border-brand-200 bg-brand-50/70 p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 text-white">
                <Sprout className="h-4 w-4" />
              </span>
              <div>
                <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">{t('hist.today')}</span>
                <h4 className="mt-1 text-sm font-extrabold text-navy-950">{t('hist.farmCreated')}</h4>
                <p className="mt-1 text-sm font-medium text-brand-800">
                  {t('dash.farmHealth')}: {farm.healthScore}/100 · {farm.crop} · {farm.name}
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* past scans */}
        <Card className="p-6">
          <p className="mb-5 flex items-center gap-2 font-display text-base font-extrabold text-navy-950">
            <ScanLine className="h-4.5 w-4.5 text-brand-600" />
            {t('hist.scans')}
          </p>
          {farm.pastScans.length === 0 && <p className="text-sm text-forest-500">{t('hist.noScans')}</p>}
          <div className="space-y-3">
            {farm.pastScans.map((s) => {
              const open = openScan === s.id
              return (
                <div key={s.id} className="overflow-hidden rounded-2xl border border-forest-100 bg-cream transition hover:border-brand-200">
                  <button onClick={() => setOpenScan(open ? null : s.id)} className="flex w-full items-center gap-3.5 p-4 text-left">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
                      <Leaf className="h-5 w-5 text-brand-600" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-extrabold text-navy-950">
                        {s.crop} · {s.condition}
                      </span>
                      <span className="block text-[11px] font-bold text-forest-500">
                        {t('hist.day')} {s.day} · {Math.round(s.confidence * 100)}% {t('result.confidence').toLowerCase()}
                      </span>
                    </span>
                    <Badge tone={s.risk === 'Low' ? 'success' : s.risk === 'Medium' ? 'warn' : 'danger'}>{t(`risk.${s.risk.toLowerCase()}`)}</Badge>
                    <ChevronDown className={cn('h-4 w-4 text-forest-400 transition-transform', open && 'rotate-180')} />
                  </button>
                  {open && (
                    <div className="border-t border-forest-100 bg-white p-4 animate-fadeIn">
                      <p className="text-sm font-semibold leading-relaxed text-forest-600">{s.note}</p>
                      <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-bold">
                        <span className="rounded-full bg-forest-100 px-2.5 py-1 text-forest-700">{t('result.severity')}: {t(`sev.${s.severity.toLowerCase()}`)}</span>
                        <span className="rounded-full bg-forest-100 px-2.5 py-1 text-forest-700">{t('result.risk')}: {t(`risk.${s.risk.toLowerCase()}`)}</span>
                        <span className="rounded-full bg-forest-100 px-2.5 py-1 text-forest-700">{t('result.confidence')}: {Math.round(s.confidence * 100)}%</span>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </Card>
      </div>
    </div>
  )
}
