import { CheckCircle2, CloudRain, Droplets, Info, Sprout } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n } from '../i18n'
import { Badge, Card, SectionHeader } from '../components/ui'
import { irrigationRationale } from '../engine/forecast'
import { cn } from '../lib/cn'

export function IrrigationPage() {
  const { t } = useI18n()
  const { farm } = useApp()
  const today = farm.irrigation[0]
  const rationale = irrigationRationale(farm)

  const rec = today.recommendation
  const recConfig = {
    no: { label: t('irr.doNot'), tone: 'bg-gradient-to-br from-ai-500 to-navy-800 text-white', badge: 'info' as const, icon: CheckCircle2 },
    light: { label: t('irr.light'), tone: 'bg-gradient-to-br from-sun-300 to-sun-500 text-sun-950', badge: 'warn' as const, icon: Droplets },
    irrigate: { label: t('irr.irrigate'), tone: 'bg-gradient-to-br from-brand-500 to-brand-700 text-white', badge: 'success' as const, icon: Sprout },
  }[rec]

  const reqLabel = t(`irr.req${today.cropRequirement === 'Low' ? 'Low' : today.cropRequirement === 'Moderate' ? 'Moderate' : 'High'}`)

  return (
    <div className="animate-fadeUp">
      <SectionHeader title={t('irr.title')} sub={t('irr.sub')} />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* today */}
        <Card className="overflow-hidden">
          <div className={cn('p-7', recConfig.tone)}>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] opacity-80">{t('irr.today')}</p>
            <div className="mt-2 flex items-center gap-4">
              <recConfig.icon className="h-12 w-12" />
              <p className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{recConfig.label}</p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                {t('irr.rain')}: {today.rainProbPct}%
              </span>
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                {t('irr.moisture')}: {today.soilMoisturePct}%
              </span>
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                {t('irr.req')}: {reqLabel}
              </span>
            </div>
          </div>

          <div className="p-6">
            <p className="flex items-center gap-2 text-sm font-extrabold text-navy-950">
              <Info className="h-4 w-4 text-ai-500" />
              {t('irr.why')}
            </p>
            <ul className="mt-3 space-y-2.5">
              {rationale.length === 0 && (
                <li className="text-sm font-semibold text-forest-600">
                  {rec === 'irrigate' ? t('irr.moisture') + ': ' + farm.soilMoisturePct + '%' : ''}
                </li>
              )}
              {rationale.map((r, i) => (
                <li key={i} className="flex items-start gap-2.5 rounded-xl border border-forest-100 bg-cream px-3.5 py-2.5 text-sm font-semibold text-navy-900">
                  <span className={cn('mt-1 h-2 w-2 shrink-0 rounded-full', r.tone === 'success' ? 'bg-brand-500' : r.tone === 'warn' ? 'bg-sun-400' : 'bg-ember-500')} />
                  {t(`irr.${r.label}`)}
                </li>
              ))}
            </ul>
            {today.amountMm > 0 && (
              <p className="mt-4 text-sm font-bold text-brand-700">
                {t('irr.amount')}: ~{today.amountMm} mm
              </p>
            )}
            <p className="mt-4 rounded-xl border border-dashed border-ai-200 bg-ai-50/50 p-3 text-xs font-semibold text-ai-900">{t('irr.simulated')}</p>
          </div>
        </Card>

        {/* 7-day plan */}
        <Card className="p-6">
          <SectionHeader title={t('irr.chart')} />
          <div className="space-y-2.5">
            {farm.irrigation.map((d, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="w-16 shrink-0 text-[11px] font-extrabold uppercase text-forest-500">
                  {i === 0 ? t('weather.today') : i === 1 ? t('common.tomorrow') : `${t('fc.day')} ${i + 1}`}
                </span>
                <div className="h-9 flex-1 overflow-hidden rounded-lg bg-forest-100">
                  <div
                    className={cn(
                      'flex h-full items-center justify-end rounded-lg px-2 text-[10px] font-extrabold text-white transition-all duration-700',
                      d.recommendation === 'no' ? 'bg-gradient-to-r from-ai-400 to-navy-600' : d.recommendation === 'light' ? 'bg-gradient-to-r from-sun-300 to-sun-500 text-sun-950' : 'bg-gradient-to-r from-brand-400 to-brand-600',
                    )}
                    style={{ width: `${d.recommendation === 'no' ? 12 : d.recommendation === 'light' ? 45 : 88}%` }}
                  >
                    {d.recommendation !== 'no' && `${d.amountMm}mm`}
                  </div>
                </div>
                <Badge tone={d.recommendation === 'no' ? 'info' : d.recommendation === 'light' ? 'warn' : 'success'} className="w-20 justify-center">
                  {d.recommendation === 'no' ? t('irr.doNot') : d.recommendation === 'light' ? t('irr.light') : t('irr.irrigate')}
                </Badge>
              </div>
            ))}
          </div>
          <div className="mt-5 space-y-1.5 text-xs font-semibold text-forest-500">
            <p className="flex items-center gap-2"><CloudRain className="h-3.5 w-3.5 text-ai-500" /> {t('irr.rain')} · {t('irr.moisture')} · {t('irr.req')}</p>
          </div>
        </Card>
      </div>
    </div>
  )
}
