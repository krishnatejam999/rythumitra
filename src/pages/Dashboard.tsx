import {
  ArrowUpRight,
  Bell,
  CloudSun,
  Droplets,
  Leaf,
  Map as MapIcon,
  MessageSquareText,
  ScanLine,
  Shield,
  Sprout,
  ThermometerSun,
  TrendingUp,
  Wheat,
} from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n } from '../i18n'
import { Card, Button, SectionHeader } from '../components/ui'
import { Gauge, HBarList } from '../components/Charts'
import { HealthScoreModal } from '../components/HealthScoreModal'
import { buildWeatherInsights } from '../engine/forecast'
import { cn } from '../lib/cn'
import type { WaterStatus } from '../types'

function waterStatus(moisture: number): WaterStatus {
  if (moisture >= 70) return 'Good'
  if (moisture >= 50) return 'Fair'
  return 'Stress'
}

export function Dashboard() {
  const { t } = useI18n()
  const { farm, navigate, setHealthModal, healthModal, latestScan } = useApp()

  const water = waterStatus(farm.soilMoisturePct)
  const weatherInsights = buildWeatherInsights(farm)
  const activeAlerts = farm.alerts.filter((a) => !a.read)

  const stats = [
    {
      icon: Leaf,
      label: t('dash.farmHealth'),
      value: `${farm.healthScore}`,
      sub: '/ 100',
      tone: 'from-brand-400 to-brand-600',
      chip: t('dash.healthTap'),
      onClick: () => setHealthModal(true),
    },
    {
      icon: Shield,
      label: t('dash.diseaseRisk'),
      value: t(`risk.${farm.baseRisk.toLowerCase()}`),
      sub: `${farm.baseDiseaseRiskPct}% · 7d`,
      tone: 'from-ember-400 to-ember-600',
      chip: t('nav.insights'),
      onClick: () => navigate('forecast'),
    },
    {
      icon: Droplets,
      label: t('dash.waterStatus'),
      value: t(`status.${water.toLowerCase()}`),
      sub: `${Math.round(farm.soilMoisturePct)}% ${t('irr.moisture')}`,
      tone: 'from-ai-400 to-ai-600',
      chip: t('irr.title'),
      onClick: () => navigate('irrigation'),
    },
    {
      icon: CloudSun,
      label: t('dash.weatherRisk'),
      value: t('risk.low'),
      sub: `${farm.weather[0].tempC}°C · ${farm.weather[1].rainProbPct}% ${t('weather.rain')}`,
      tone: 'from-navy-400 to-navy-600',
      chip: t('weather.title'),
      onClick: () => navigate('weather'),
    },
    {
      icon: TrendingUp,
      label: t('dash.expectedYield'),
      value: `${farm.yield.current}`,
      sub: `${t('yield.tons')} · ${farm.areaAcres} ${t('farms.unit')}`,
      tone: 'from-sun-400 to-sun-600',
      chip: t('yield.title'),
      onClick: () => navigate('yield'),
    },
  ]

  return (
    <div className="animate-fadeUp">
      {/* header row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-600">{t('dash.welcome')} 👋</p>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-navy-950 sm:text-3xl">{t('dash.title')}</h1>
          <p className="mt-1 text-sm text-forest-600">
            {farm.emoji} {farm.name} · {farm.district}, {farm.state} · {farm.crop} · {farm.areaAcres} {t('farms.unit')}
          </p>
        </div>
        <Button size="lg" onClick={() => navigate('scan')}>
          <ScanLine className="h-4 w-4" />
          {t('cta.scanMyCrop')}
        </Button>
      </div>

      {/* stat cards */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((s, i) => (
          <button
            key={i}
            onClick={s.onClick}
            className="group relative overflow-hidden rounded-2xl border border-forest-100 bg-white p-4 text-left shadow-card transition-all hover:-translate-y-0.5 hover:shadow-soft"
          >
            <span className={cn('inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md', s.tone)}>
              <s.icon className="h-5 w-5" />
            </span>
            <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-forest-500">{s.label}</p>
            <p className="mt-0.5 flex items-baseline gap-1 font-display text-2xl font-extrabold tracking-tight text-navy-950">
              {s.value}
              <span className="text-xs font-bold text-forest-400">{s.sub}</span>
            </p>
            <span className="mt-2 inline-flex items-center gap-0.5 text-[11px] font-bold text-brand-600 opacity-0 transition-opacity group-hover:opacity-100">
              {s.chip} <ArrowUpRight className="h-3 w-3" />
            </span>
          </button>
        ))}
      </div>

      {/* main grid */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* health score + overview */}
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6">
            <SectionHeader
              title={
                <span className="flex items-center gap-2">
                  <Sprout className="h-5 w-5 text-brand-600" />
                  {t('health.title')}
                </span>
              }
              action={
                <button onClick={() => setHealthModal(true)} className="flex items-center gap-1 text-xs font-bold text-brand-600 hover:text-brand-700">
                  {t('health.how')} <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              }
            />
            <div className="grid items-center gap-6 sm:grid-cols-[auto_1fr]">
              <div className="flex justify-center">
                <Gauge value={farm.healthScore} label={`${farm.healthScore}`} sublabel="/ 100" size={170} />
              </div>
              <div>
                <HBarList
                  items={[
                    { label: t('health.crop'), value: farm.healthBreakdown.crop },
                    { label: t('health.water'), value: farm.healthBreakdown.water },
                    { label: t('health.disease'), value: farm.healthBreakdown.disease },
                    { label: t('health.weather'), value: farm.healthBreakdown.weather },
                    { label: t('health.nutrient'), value: farm.healthBreakdown.nutrient },
                  ]}
                />
              </div>
            </div>
          </Card>

          {/* quick actions */}
          <div className="grid gap-3 sm:grid-cols-3">
            <button
              onClick={() => navigate('scan')}
              className="group flex items-center gap-3 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 p-4 text-left text-white shadow-lg shadow-brand-600/25 transition hover:brightness-110"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <ScanLine className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-extrabold">{t('dash.quickScan')}</span>
                <span className="block text-xs text-white/75">{t('dash.scanHint')}</span>
              </span>
            </button>
            <button
              onClick={() => navigate('copilot')}
              className="group flex items-center gap-3 rounded-2xl bg-navy-900 p-4 text-left text-white shadow-lg shadow-navy-900/20 transition hover:bg-navy-800"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ai-400/20 text-ai-300">
                <MessageSquareText className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-extrabold">{t('cta.askMitra')}</span>
                <span className="block text-xs text-white/60">Telugu · हिन्दी · தமிழ் …</span>
              </span>
            </button>
            <button
              onClick={() => navigate('twin')}
              className="group flex items-center gap-3 rounded-2xl border border-forest-100 bg-white p-4 text-left shadow-card transition hover:-translate-y-0.5"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest-100 text-brand-700">
                <MapIcon className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-extrabold text-navy-950">{t('dash.openTwin')}</span>
                <span className="block text-xs text-forest-500">{farm.zones.length} {t('nav.farm').toLowerCase()} · {t('twin.sub')}</span>
              </span>
            </button>
          </div>

          {/* weather mini */}
          <Card className="p-6">
            <SectionHeader
              title={t('weather.title')}
              action={
                <button onClick={() => navigate('weather')} className="flex items-center gap-1 text-xs font-bold text-brand-600 hover:text-brand-700">
                  {t('dash.viewAll')} <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              }
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-4 rounded-2xl bg-gradient-to-br from-navy-900 to-navy-950 p-4 text-white">
                <ThermometerSun className="h-9 w-9 text-sun-300" />
                <div>
                  <p className="text-2xl font-extrabold">{farm.weather[0].tempC}°C</p>
                  <p className="text-xs font-semibold text-white/60">
                    {t(`weather.c.${farm.weather[0].condition}`)} · {t('weather.humidity')} {farm.weather[0].humidityPct}%
                  </p>
                </div>
                <div className="ml-auto text-right">
                  <p className="text-lg font-extrabold text-ai-300">{farm.weather[0].rainProbPct}%</p>
                  <p className="text-[10px] font-bold uppercase text-white/50">{t('weather.rain')}</p>
                </div>
              </div>
              <div className="space-y-2">
                {weatherInsights.map((ins, i) => (
                  <div key={i} className="flex items-start gap-2 rounded-xl border border-forest-100 bg-cream px-3 py-2">
                    <span className={cn('mt-1 h-2 w-2 shrink-0 rounded-full', ins.tone === 'warn' ? 'bg-sun-400' : ins.tone === 'success' ? 'bg-brand-400' : 'bg-ai-400')} />
                    <p className="text-xs font-semibold leading-snug text-navy-900">{t(ins.key)}</p>
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-3 text-[11px] font-semibold text-forest-400">{t('weather.simulated')}</p>
          </Card>
        </div>

        {/* right column: alerts + zones */}
        <div className="space-y-6">
          <Card className="p-6">
            <SectionHeader
              title={t('dash.alertCenter')}
              action={
                <button onClick={() => navigate('alerts')} className="flex items-center gap-1 text-xs font-bold text-brand-600 hover:text-brand-700">
                  {t('dash.viewAlerts')} <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              }
            />
            {activeAlerts.length === 0 && <p className="text-sm text-forest-500">{t('alerts.noAlerts')}</p>}
            <div className="space-y-3">
              {activeAlerts.slice(0, 3).map((a) => (
                <button
                  key={a.id}
                  onClick={() => navigate('alerts')}
                  className="group flex w-full items-start gap-3 rounded-2xl border border-forest-100 p-3.5 text-left transition hover:border-brand-200 hover:bg-brand-50/40"
                >
                  <span
                    className={cn(
                      'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
                      a.level === 'high' ? 'bg-ember-100 text-ember-600' : a.level === 'medium' ? 'bg-sun-100 text-sun-600' : 'bg-ai-100 text-ai-600',
                    )}
                  >
                    <Bell className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-extrabold text-navy-950">{a.title}</span>
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-forest-600">{a.message}</span>
                    <span className="mt-1 block text-[10px] font-bold text-forest-400">{a.timeLabel}</span>
                  </span>
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <SectionHeader
              title={t('dash.overview')}
              action={
                <button onClick={() => navigate('twin')} className="flex items-center gap-1 text-xs font-bold text-brand-600 hover:text-brand-700">
                  {t('dash.openTwin')} <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              }
            />
            <div className="space-y-2.5">
              {farm.zones.map((z) => (
                <div key={z.id} className="flex items-center gap-3 rounded-xl border border-forest-100 bg-cream px-3.5 py-2.5">
                  <span
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-white',
                      z.status === 'healthy' ? 'bg-brand-500' : z.status === 'warning' ? 'bg-sun-400 text-sun-900' : 'bg-ember-500',
                    )}
                  >
                    {z.label.replace('Zone ', '')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-navy-950">{t(`twin.${z.status}`)}</p>
                    <p className="text-[11px] font-semibold text-forest-500">
                      {t('twin.cropHealth')} {z.cropHealth} · {t('twin.diseaseRisk')} {t(`risk.${z.diseaseRisk.toLowerCase()}`)}
                    </p>
                  </div>
                  <Wheat className="h-4 w-4 text-forest-300" />
                </div>
              ))}
            </div>
          </Card>

          {/* latest scan preview */}
          {latestScan?.result && (
            <Card className="p-5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-brand-600">{t('hist.scans')}</p>
              <button onClick={() => navigate('result')} className="mt-2 flex w-full items-center gap-3 rounded-2xl bg-navy-950 p-3.5 text-left text-white transition hover:bg-navy-900">
                <img src={latestScan.result.imageDataUrl} alt="" className="h-12 w-12 rounded-xl object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-extrabold">{latestScan.result.condition}</span>
                  <span className="block text-[11px] text-white/60">
                    {Math.round(latestScan.result.confidence * 100)}% · {t(`risk.${latestScan.result.risk.toLowerCase()}`)}
                  </span>
                </span>
                <ArrowUpRight className="h-4 w-4 text-ai-300" />
              </button>
            </Card>
          )}
        </div>
      </div>

      <HealthScoreModal open={healthModal} onClose={() => setHealthModal(false)} />
    </div>
  )
}
