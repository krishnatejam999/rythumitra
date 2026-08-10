import { Info, TrendingDown, TrendingUp } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n } from '../i18n'
import { Badge, Card, SectionHeader } from '../components/ui'
import { SevenDayBars } from '../components/Charts'
import { buildRiskForecast } from '../engine/forecast'
import { cn } from '../lib/cn'

export function ForecastPage() {
  const { t } = useI18n()
  const { farm, latestScan } = useApp()
  const level = latestScan?.result?.risk ?? farm.baseRisk
  const forecast = buildRiskForecast(farm, level)

  return (
    <div className="animate-fadeUp">
      <SectionHeader title={t('fc.title')} sub={t('fc.sub')} />

      <Card className="p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-forest-500">{t('fc.riskLevel')}:</span>
            <Badge tone={level === 'Low' ? 'success' : level === 'Medium' ? 'warn' : 'danger'}>{t(`risk.${level.toLowerCase()}`)}</Badge>
          </div>
          <span
            className={cn(
              'flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold',
              forecast.trend === 'increasing' ? 'bg-ember-100 text-ember-700' : forecast.trend === 'falling' ? 'bg-brand-100 text-brand-700' : 'bg-forest-100 text-forest-700',
            )}
          >
            {forecast.trend === 'increasing' ? <TrendingUp className="h-3.5 w-3.5" /> : forecast.trend === 'falling' ? <TrendingDown className="h-3.5 w-3.5" /> : <Info className="h-3.5 w-3.5" />}
            {t(`info.risk${forecast.trend === 'increasing' ? 'Increasing' : forecast.trend === 'falling' ? 'Falling' : 'Stable'}`)}
          </span>
        </div>

        <SevenDayBars
          days={forecast.days.map((d, i) => ({
            label: i === 0 ? t('fc.today') : i === 1 ? t('fc.tomorrow') : `${t('fc.day')} ${i + 1}`,
            value: d.riskPct,
            sub: `${d.humidityPct}% ${t('weather.humidity').toLowerCase()}`,
          }))}
          colorFor={(v) => (v >= 55 ? 'bg-gradient-to-t from-ember-500 to-ember-300' : v >= 30 ? 'bg-gradient-to-t from-sun-400 to-sun-300' : 'bg-gradient-to-t from-brand-500 to-brand-300')}
          highlight={4}
        />

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-forest-100 bg-cream p-4">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-forest-400">{t('fc.trigger')}</p>
            <p className="mt-1 flex items-center gap-2 text-sm font-bold text-navy-900">
              <span className="h-2 w-2 rounded-full bg-ai-500" />
              {t('weather.insight1')}
            </p>
          </div>
          <div className="rounded-2xl border border-forest-100 bg-cream p-4">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-forest-400">{t('weather.insightTitle')}</p>
            <p className="mt-1 flex items-center gap-2 text-sm font-bold text-navy-900">
              <span className="h-2 w-2 rounded-full bg-sun-500" />
              {t('weather.insight2')}
            </p>
          </div>
        </div>

        <p className="mt-5 rounded-xl border border-dashed border-ai-200 bg-ai-50/50 p-3.5 text-xs font-semibold leading-relaxed text-ai-900">
          {t('fc.note')} · {t(`info.risk${forecast.trend === 'increasing' ? 'Increasing' : forecast.trend === 'falling' ? 'Falling' : 'Stable'}`)}
        </p>
      </Card>
    </div>
  )
}
