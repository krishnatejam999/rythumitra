import { ArrowDownRight, ArrowUpRight, Banknote, Info, Landmark, TrendingUp } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n } from '../i18n'
import { CROP_NAMES } from '../i18n'
import { Badge, Card, SectionHeader } from '../components/ui'
import { getMarketForCrop, MARKET } from '../data/market'
import { cn } from '../lib/cn'

export function MarketPage() {
  const { t, lang } = useI18n()
  const { farm } = useApp()

  const active = getMarketForCrop(farm.id)
  const maxPrice = active ? Math.max(...active.weekTrend) : 1

  return (
    <div className="animate-fadeUp">
      <SectionHeader
        title={t('market.title')}
        sub={t('market.sub', { crop: CROP_NAMES[lang][farm.id] ?? farm.crop })}
        action={<Badge tone="warn">{t('market.demo')}</Badge>}
      />

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      {/* current farm crop */}
      {!active && (
        <Card className="p-6">
          <p className="text-sm font-semibold text-forest-600">{t('market.noData')}</p>
        </Card>
      )}
      {active && (
          <Card className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-forest-500">{t('market.current')}</p>
                <p className="mt-1 font-display text-3xl font-extrabold tracking-tight text-navy-950">
                  ₹{active.avgPrice.toLocaleString('en-IN')}
                  <span className="ml-2 text-sm font-bold text-forest-500">/ {t(`market.unit.${active.unit}`)}</span>
                </p>
              </div>
              <span
                className={cn(
                  'flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-extrabold',
                  active.weekTrend[6] >= active.weekTrend[0] ? 'bg-brand-100 text-brand-800' : 'bg-ember-100 text-ember-700',
                )}
              >
                {active.weekTrend[6] >= active.weekTrend[0] ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                {active.weekTrend[6] >= active.weekTrend[0] ? '+' : ''}
                {Math.round(((active.weekTrend[6] - active.weekTrend[0]) / active.weekTrend[0]) * 100)}% {t('market.week')}
              </span>
            </div>

            {/* 7-day trend */}
            <p className="mt-6 flex items-center gap-1.5 text-sm font-bold text-navy-950">
              <TrendingUp className="h-4 w-4 text-brand-600" />
              {t('market.trend')}
            </p>
            <div className="mt-3 flex h-36 items-end gap-2 sm:gap-3">
              {active.weekTrend.map((p, i) => (
                <div key={i} className="group flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-[10px] font-bold text-forest-500 opacity-0 transition group-hover:opacity-100">₹{p}</span>
                  <div
                    className={cn(
                      'w-full rounded-t-lg transition-all',
                      i === 6 ? 'bg-gradient-to-t from-brand-600 to-brand-400' : 'bg-gradient-to-t from-forest-200 to-forest-100 group-hover:from-forest-300',
                    )}
                    style={{ height: `${(p / maxPrice) * 100}%` }}
                  />
                  <span className="text-[9px] font-bold uppercase text-forest-400">{i === 6 ? t('market.today') : `D${i + 1}`}</span>
                </div>
              ))}
            </div>

            {/* mandi quotes */}
            <p className="mt-6 flex items-center gap-1.5 text-sm font-bold text-navy-950">
              <Landmark className="h-4 w-4 text-navy-500" />
              {t('market.mandis')}
            </p>
            <div className="mt-3 space-y-2.5">
              {active.quotes.map((q) => (
                <div key={q.mandi} className="flex items-center gap-3 rounded-2xl border border-forest-100 bg-cream px-4 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-white">
                    <Banknote className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold text-navy-950">{q.mandi}</p>
                    <p className="text-[11px] font-semibold text-forest-500">{q.state}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-sm font-extrabold text-navy-950">₹{q.pricePerQuintal.toLocaleString('en-IN')}</p>
                    <p className={cn('text-[11px] font-bold', q.changePct >= 0 ? 'text-brand-600' : 'text-ember-600')}>
                      {q.changePct >= 0 ? '+' : ''}
                      {q.changePct}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* other crops + notes */}
        <div className="space-y-6">
          <Card className="p-6">
            <SectionHeader title={t('market.others')} />
            <div className="space-y-2">
              {MARKET.filter((m) => m.cropId !== farm.id).map((m) => {
                const up = m.weekTrend[6] >= m.weekTrend[0]
                return (
                  <div key={m.cropId} className="flex items-center justify-between gap-3 rounded-xl border border-forest-100 px-3.5 py-2.5">
                    <span className="text-sm font-bold text-navy-950">{CROP_NAMES[lang][m.cropId] ?? m.cropId}</span>
                    <span className="flex items-center gap-2">
                      <span className="font-display text-sm font-extrabold text-navy-950">₹{m.avgPrice.toLocaleString('en-IN')}</span>
                      <span className={cn('text-[11px] font-bold', up ? 'text-brand-600' : 'text-ember-600')}>{up ? '↑' : '↓'}</span>
                    </span>
                  </div>
                )
              })}
            </div>
            <div className="mt-4 flex items-start gap-2 rounded-2xl border border-ai-200 bg-ai-50/60 p-3.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-ai-600" />
              <p className="text-xs font-semibold leading-relaxed text-ai-900">{t('market.note')}</p>
            </div>
          </Card>

          <Card className="p-6">
            <SectionHeader title={t('market.insight.title')} />
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-start gap-2.5 rounded-xl border border-forest-100 bg-cream px-3.5 py-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-400" />
                  <p className="text-xs font-semibold leading-relaxed text-navy-900">{t(`market.insight.${i + 1}`)}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] font-semibold text-forest-400">{t('market.demoNote')}</p>
          </Card>
        </div>
      </div>
    </div>
  )
}
