import { Info, TrendingUp } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n } from '../i18n'
import { Badge, Card, SectionHeader } from '../components/ui'
import { HBarList } from '../components/Charts'
import { cn } from '../lib/cn'

export function YieldPage() {
  const { t } = useI18n()
  const { farm } = useApp()
  const y = farm.yield

  const estimates = [
    { label: t('yield.current'), value: y.current, tone: 'from-brand-500 to-brand-700' },
    { label: t('yield.best'), value: y.bestCase, tone: 'from-ai-400 to-ai-600' },
    { label: t('yield.riskAdj'), value: y.riskAdjusted, tone: 'from-sun-400 to-sun-600' },
  ]
  const max = Math.max(y.bestCase, y.current, y.riskAdjusted, 1)

  return (
    <div className="animate-fadeUp">
      <SectionHeader title={t('yield.title')} sub={t('yield.sub')} />

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card className="p-6">
          <div className="space-y-4">
            {estimates.map((e, i) => (
              <div key={i} className="rounded-2xl border border-forest-100 bg-cream p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-forest-500">{e.label}</p>
                  <Badge tone={i === 0 ? 'brand' : i === 1 ? 'cyan' : 'warn'}>
                    {i === 0 ? t('common.estimated') : i === 1 ? t('yield.best') : t('yield.riskAdj')}
                  </Badge>
                </div>
                <p className="mt-1 font-display text-4xl font-extrabold tracking-tight text-navy-950">
                  {e.value}
                  <span className="ml-1.5 text-base font-bold text-forest-500">{t('yield.tons')}</span>
                </p>
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-forest-100">
                  <div
                    className={cn('h-full rounded-full bg-gradient-to-r', e.tone)}
                    style={{ width: `${(e.value / max) * 100}%`, animation: 'growBar 0.9s ease-out both', transformOrigin: 'left' }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 flex items-start gap-2 rounded-xl border border-dashed border-ai-200 bg-ai-50/50 p-3.5 text-xs font-semibold leading-relaxed text-ai-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            {t('yield.note')}
          </p>
        </Card>

        <Card className="p-6">
          <SectionHeader
            title={
              <span className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-brand-600" />
                {t('yield.factors')}
              </span>
            }
          />
          <HBarList
            items={y.factors.map((f) => ({
              label: f.label,
              value: f.weightPct,
              note: f.impact === 'positive' ? '▲' : f.impact === 'negative' ? '▼' : '—',
            }))}
            toneFor={(v) => (v >= 80 ? 'brand' : v >= 55 ? 'warn' : 'danger')}
          />
        </Card>
      </div>
    </div>
  )
}
