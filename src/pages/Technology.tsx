import { Boxes, Cpu, Layers, Network, Server, Terminal } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n } from '../i18n'
import { Badge, Card, SectionHeader } from '../components/ui'
import { cn } from '../lib/cn'

export function TechnologyPage() {
  const { t } = useI18n()
  const { apiModeLabel } = useApp()

  const stacks: {
    title: string
    icon: React.ComponentType<{ className?: string }>
    items: { name: string; note: string; status: 'live' | 'planned' }[]
    tone: string
  }[] = [
    {
      title: 'Frontend',
      icon: Layers,
      tone: 'from-brand-400 to-brand-600',
      items: [
        { name: 'React 18', note: 'Component UI', status: 'live' },
        { name: 'TypeScript', note: 'Strict, typed models', status: 'live' },
        { name: 'Tailwind CSS', note: 'Design system', status: 'live' },
        { name: 'Vite', note: 'Build & dev server', status: 'live' },
      ],
    },
    {
      title: 'AI / Inference',
      icon: Cpu,
      tone: 'from-ai-400 to-ai-600',
      items: [
        { name: 'Demo AI Engine', note: 'In-browser prototype inference — clearly labelled', status: 'live' },
        { name: 'Python · TensorFlow / PyTorch / ONNX', note: 'Pluggable behind the same scan API', status: 'planned' },
        { name: 'Computer Vision (OpenCV)', note: 'Preprocessing pipeline', status: 'planned' },
      ],
    },
    {
      title: 'Backend & Data',
      icon: Server,
      tone: 'from-navy-400 to-navy-600',
      items: [
        { name: 'Node + Express', note: `Reference API server (status: ${apiModeLabel})`, status: 'live' },
        { name: 'FastAPI', note: 'Planned production backend', status: 'planned' },
        { name: 'PostgreSQL', note: 'Farms · scans · predictions · events', status: 'planned' },
      ],
    },
    {
      title: 'Future Connectivity',
      icon: Network,
      tone: 'from-sun-400 to-sun-600',
      items: [
        { name: 'MQTT / LoRaWAN', note: 'Field IoT sensors', status: 'planned' },
        { name: 'Satellite & drone imagery', note: 'Farm-scale monitoring', status: 'planned' },
        { name: 'Live weather APIs', note: 'Replace simulated forecasts', status: 'planned' },
      ],
    },
  ]

  return (
    <div className="animate-fadeUp">
      <SectionHeader title={t('nav.technology')} sub={t('landing.tech.sub')} />

      <div className="grid gap-5 sm:grid-cols-2">
        {stacks.map((s, i) => (
          <Card key={i} className="p-6">
            <div className="flex items-center gap-3">
              <span className={cn('flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md', s.tone)}>
                <s.icon className="h-5 w-5" />
              </span>
              <h3 className="font-display text-lg font-extrabold text-navy-950">{s.title}</h3>
            </div>
            <div className="mt-4 space-y-2.5">
              {s.items.map((item, j) => (
                <div key={j} className="flex items-start justify-between gap-3 rounded-xl border border-forest-100 bg-cream px-3.5 py-2.5">
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-navy-950">{item.name}</p>
                    <p className="text-[11px] font-semibold text-forest-500">{item.note}</p>
                  </div>
                  <Badge tone={item.status === 'live' ? 'success' : 'neutral'} className="shrink-0">
                    {item.status === 'live' ? 'In use' : 'Planned'}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-6 p-6">
        <p className="flex items-center gap-2 text-sm font-semibold leading-relaxed text-forest-600">
          <Boxes className="h-4 w-4 shrink-0 text-brand-600" />
          {t('landing.tech.sub')} — {t('result.badgeNote')}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {['demo-engine', 'api-server'].map((m) => (
            <span
              key={m}
              className={cn(
                'rounded-full px-3 py-1 text-[11px] font-extrabold',
                apiModeLabel === m ? 'bg-brand-600 text-white' : 'bg-forest-100 text-forest-500',
              )}
            >
              {t(`mode.${m}`)}
            </span>
          ))}
        </div>
      </Card>

      <p className="mt-6 flex items-center gap-2 text-xs font-semibold text-forest-400">
        <Terminal className="h-3.5 w-3.5" />
        {t('app.disclaimer')}
      </p>
    </div>
  )
}
