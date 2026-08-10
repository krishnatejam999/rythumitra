import { ArrowDown, Cpu, Database, Leaf, MessageSquareText, Radio, Satellite, ScanLine, ShieldCheck, Sprout, Wind } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n } from '../i18n'
import { Badge, Card, SectionHeader } from '../components/ui'
import { cn } from '../lib/cn'

export function ArchitecturePage() {
  const { t } = useI18n()
  const { navigate } = useApp()

  const pipeline = [
    { icon: ScanLine, label: 'Crop Image', sub: 'Photo from farmer\u2019s phone', tone: 'from-forest-400 to-forest-600' },
    { icon: ScanLine, label: 'Image Preprocessing', sub: 'Resize · enhance · normalise', tone: 'from-brand-400 to-brand-600' },
    { icon: Cpu, label: 'AI Disease Inference', sub: 'Demo engine today · ML model tomorrow', tone: 'from-ai-400 to-ai-600' },
    { icon: ScanLine, label: 'Disease Classification', sub: 'Top condition + alternatives', tone: 'from-ai-500 to-ai-700' },
    { icon: ScanLine, label: 'Confidence + Severity', sub: 'Explainable probability & impact', tone: 'from-brand-500 to-brand-700' },
    { icon: Sprout, label: 'Farm Context Engine', sub: 'Weather + soil + crop + growth stage', tone: 'from-emerald-400 to-emerald-600' },
    { icon: Wind, label: 'Risk Prediction', sub: '7-day disease & irrigation outlook', tone: 'from-sun-400 to-sun-600' },
    { icon: MessageSquareText, label: 'Recommendation Engine', sub: 'Safe, expert-checked next actions', tone: 'from-navy-400 to-navy-600' },
    { icon: MessageSquareText, label: 'Multilingual AI', sub: '7 Indian languages · text + voice', tone: 'from-ai-500 to-ai-700' },
  ]

  const future = [
    { icon: Satellite, label: 'Satellite imagery' },
    { icon: Satellite, label: 'Drone imagery' },
    { icon: Radio, label: 'IoT sensors (MQTT / LoRaWAN)' },
    { icon: Wind, label: 'Live weather APIs' },
  ]

  return (
    <div className="animate-fadeUp">
      <SectionHeader title={t('landing.arch.title')} sub={t('landing.tech.sub')} />

      {/* pipeline */}
      <Card className="p-6 sm:p-8">
        <div className="mx-auto max-w-2xl">
          {pipeline.map((step, i) => (
            <div key={i} className="relative">
              <div
                className={cn(
                  'flex items-center gap-4 rounded-2xl border p-4 transition hover:-translate-y-0.5',
                  i === 0 ? 'border-forest-300 bg-forest-50' : i === pipeline.length - 1 ? 'border-ai-300 bg-ai-50' : 'border-forest-100 bg-cream',
                )}
              >
                <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md', step.tone)}>
                  <step.icon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-base font-extrabold text-navy-950">{step.label}</span>
                  <span className="block text-xs font-semibold text-forest-500">{step.sub}</span>
                </span>
                <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-forest-400">{i + 1}</span>
              </div>
              {i < pipeline.length - 1 && (
                <div className="flex justify-center py-1.5">
                  <ArrowDown className="h-4 w-4 text-brand-400" />
                </div>
              )}
            </div>
          ))}

          {/* farmer */}
          <div className="mt-2 flex items-center gap-4 rounded-2xl bg-gradient-to-r from-brand-600 to-navy-900 p-5 text-white shadow-xl shadow-brand-700/25">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
              <Leaf className="h-6 w-6 text-brand-200" />
            </span>
            <div>
              <p className="font-display text-lg font-extrabold">👨‍🌾 {t('nav.farm')}</p>
              <p className="text-xs font-semibold text-white/70">{t('app.tagline')}</p>
            </div>
          </div>
        </div>
      </Card>

      {/* future integrations + trust */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <p className="mb-4 text-xs font-extrabold uppercase tracking-wider text-forest-500">{t('landing.fusion.future')}</p>
          <div className="grid grid-cols-2 gap-3">
            {future.map((f, i) => (
              <div key={i} className="flex items-center gap-3 rounded-2xl border border-dashed border-forest-200 bg-cream p-4">
                <f.icon className="h-5 w-5 text-forest-400" />
                <span className="text-sm font-bold text-forest-600">{f.label}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs font-semibold leading-relaxed text-forest-500">
            {t('weather.simulated')} · {t('nut.simulated')}
          </p>
        </Card>

        <Card className="p-6">
          <p className="mb-4 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-forest-500">
            <ShieldCheck className="h-4 w-4 text-brand-600" />
            {t('landing.trust.title')}
          </p>
          <p className="text-sm font-semibold leading-relaxed text-forest-700">{t('landing.trust.body')}</p>
          <ul className="mt-4 space-y-2">
            {['landing.trust.p1', 'landing.trust.p2', 'landing.trust.p3'].map((k, i) => (
              <li key={i} className="flex items-start gap-2 text-sm font-semibold text-navy-900">
                <Badge tone="brand" className="mt-0.5">✓</Badge>
                {t(k)}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* API teaser */}
      <Card className="mt-6 p-6">
        <p className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-forest-500">
          <Database className="h-4 w-4 text-brand-600" />
          REST API · <code className="rounded bg-forest-100 px-1.5 py-0.5 font-mono text-[10px] text-brand-700">docs/API.md</code>
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {[
            'POST /api/ai/scan',
            'POST /api/ai/disease-risk',
            'GET /api/farm/:id',
            'GET /api/weather/:farmId',
            'GET /api/irrigation/:farmId',
            'GET /api/alerts/:farmId',
            'POST /api/copilot',
            'POST /api/farms',
          ].map((ep) => (
            <code key={ep} className="rounded-lg border border-forest-100 bg-navy-950 px-3 py-2 font-mono text-[11px] font-semibold text-ai-300">
              {ep}
            </code>
          ))}
        </div>
        <button onClick={() => navigate('technology')} className="mt-4 text-sm font-bold text-brand-600 hover:text-brand-700">
          {t('nav.technology')} →
        </button>
      </Card>
    </div>
  )
}
