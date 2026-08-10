import { CloudRain, Droplets, Lightbulb, ThermometerSun, Wind } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n } from '../i18n'
import { Badge, Card, SectionHeader } from '../components/ui'
import { buildWeatherInsights } from '../engine/forecast'
import { cn } from '../lib/cn'
import type { WeatherCondition } from '../types'

const CONDITION_ICON: Record<WeatherCondition, string> = {
  Clear: '☀️',
  'Partly Cloudy': '⛅',
  Cloudy: '☁️',
  Rain: '🌧️',
  Thunderstorm: '⛈️',
  Haze: '🌫️',
  Overcast: '☁️',
}

export function WeatherPage() {
  const { t } = useI18n()
  const { farm } = useApp()
  const insights = buildWeatherInsights(farm)
  const today = farm.weather[0]

  return (
    <div className="animate-fadeUp">
      <SectionHeader title={t('weather.title')} sub={t('weather.sub')} />

      {/* current */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          { icon: ThermometerSun, label: t('weather.temp'), value: `${today.tempC}°C`, tone: 'from-sun-400 to-sun-600' },
          { icon: Droplets, label: t('weather.humidity'), value: `${today.humidityPct}%`, tone: 'from-ai-400 to-ai-600' },
          { icon: CloudRain, label: t('weather.rain'), value: `${today.rainProbPct}%`, tone: 'from-navy-400 to-navy-600' },
          { icon: Wind, label: t('weather.wind'), value: `${today.windKph} km/h`, tone: 'from-brand-400 to-brand-600' },
          {
            icon: Lightbulb,
            label: t('weather.condition'),
            value: `${CONDITION_ICON[today.condition]} ${t(`weather.c.${today.condition}`)}`,
            tone: 'from-emerald-400 to-brand-600',
          },
        ].map((c, i) => (
          <Card key={i} className="p-4">
            <span className={cn('inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br text-white', c.tone)}>
              <c.icon className="h-4.5 w-4.5" />
            </span>
            <p className="mt-2.5 text-[10px] font-bold uppercase tracking-wider text-forest-400">{c.label}</p>
            <p className="mt-0.5 font-display text-xl font-extrabold text-navy-950">{c.value}</p>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* 7-day */}
        <Card className="p-6">
          <SectionHeader title={t('weather.week')} />
          <div className="space-y-2.5">
            {farm.weather.map((w, i) => (
              <div
                key={i}
                className={cn(
                  'flex items-center gap-4 rounded-2xl border px-4 py-3',
                  i === 0 ? 'border-brand-300 bg-brand-50/70' : 'border-forest-100 bg-cream',
                )}
              >
                <span className="w-16 shrink-0 text-xs font-extrabold uppercase text-forest-500">
                  {i === 0 ? t('weather.today') : i === 1 ? t('common.tomorrow') : `${t('fc.day')} ${i + 1}`}
                </span>
                <span className="text-2xl">{CONDITION_ICON[w.condition]}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-navy-950">{t(`weather.c.${w.condition}`)}</p>
                  <div className="mt-1.5 flex items-center gap-3 text-[11px] font-semibold text-forest-500">
                    <span className="flex items-center gap-1"><ThermometerSun className="h-3 w-3" />{w.tempC}°C</span>
                    <span className="flex items-center gap-1"><Droplets className="h-3 w-3" />{w.humidityPct}%</span>
                    <span className="flex items-center gap-1"><CloudRain className="h-3 w-3" />{w.rainProbPct}%</span>
                  </div>
                </div>
                {i === 0 && <Badge tone="brand">{t('common.now')}</Badge>}
              </div>
            ))}
          </div>
        </Card>

        {/* insights */}
        <Card className="p-6">
          <SectionHeader title={t('weather.insightTitle')} />
          <div className="space-y-3">
            {insights.map((ins, i) => (
              <div key={i} className="flex items-start gap-3 rounded-2xl border border-forest-100 bg-cream p-4">
                <span className={cn('mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full', ins.tone === 'warn' ? 'bg-sun-400' : ins.tone === 'success' ? 'bg-brand-500' : 'bg-ai-500')} />
                <p className="text-sm font-semibold leading-relaxed text-navy-900">{t(ins.key)}</p>
              </div>
            ))}
            <div className="rounded-2xl border border-dashed border-ai-200 bg-ai-50/50 p-4">
              <p className="text-xs font-semibold leading-relaxed text-ai-900">{t('weather.simulated')}</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
