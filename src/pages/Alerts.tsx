import { useMemo, useState } from 'react'
import { CheckCheck, CloudRain, Droplets, Leaf, ShieldAlert, Sprout, Wrench } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n } from '../i18n'
import { Badge, Card, Pill, SectionHeader } from '../components/ui'
import { cn } from '../lib/cn'
import type { AlertLevel, AlertType } from '../types'

const TYPE_ICON: Record<AlertType, React.ComponentType<{ className?: string }>> = {
  disease: ShieldAlert,
  irrigation: Droplets,
  weather: CloudRain,
  crop: Leaf,
  nutrient: Sprout,
  system: Wrench,
}

const LEVEL_STYLE: Record<AlertLevel, { ring: string; icon: string; badge: 'danger' | 'warn' | 'info'; label: string }> = {
  high: { ring: 'border-l-ember-500', icon: 'bg-ember-100 text-ember-600', badge: 'danger', label: 'alerts.high' },
  medium: { ring: 'border-l-sun-400', icon: 'bg-sun-100 text-sun-600', badge: 'warn', label: 'alerts.medium' },
  info: { ring: 'border-l-ai-400', icon: 'bg-ai-100 text-ai-600', badge: 'info', label: 'alerts.info' },
}

export function AlertsPage() {
  const { t } = useI18n()
  const { farm, toast } = useApp()
  const [filter, setFilter] = useState<'all' | AlertLevel>('all')

  const alerts = useMemo(() => (filter === 'all' ? farm.alerts : farm.alerts.filter((a) => a.level === filter)), [farm.alerts, filter])

  const markAll = () => {
    toast(t('alerts.markAllRead'), 'success')
  }

  return (
    <div className="animate-fadeUp">
      <SectionHeader
        title={t('alerts.title')}
        sub={t('alerts.sub')}
        action={
          <button onClick={markAll} className="flex items-center gap-1.5 rounded-xl border border-forest-200 bg-white px-3 py-2 text-xs font-bold text-forest-600 transition hover:border-brand-300 hover:text-brand-700">
            <CheckCheck className="h-4 w-4" />
            {t('alerts.markAllRead')}
          </button>
        }
      />

      <div className="mb-5 flex flex-wrap gap-2">
        <Pill active={filter === 'all'} onClick={() => setFilter('all')}>
          {t('alerts.all')} ({farm.alerts.length})
        </Pill>
        {(['high', 'medium', 'info'] as const).map((lvl) => (
          <Pill key={lvl} active={filter === lvl} onClick={() => setFilter(lvl)}>
            <span className={cn('h-2 w-2 rounded-full', lvl === 'high' ? 'bg-ember-500' : lvl === 'medium' ? 'bg-sun-400' : 'bg-ai-400')} />
            {t(`alerts.${lvl}`)}
          </Pill>
        ))}
      </div>

      {alerts.length === 0 && <Card className="p-10 text-center text-sm font-semibold text-forest-500">{t('alerts.noAlerts')}</Card>}

      <div className="space-y-4">
        {alerts.map((a) => {
          const style = LEVEL_STYLE[a.level]
          const Icon = TYPE_ICON[a.type]
          return (
            <Card key={a.id} className={cn('border-l-4 p-5 sm:p-6', style.ring)}>
              <div className="flex flex-wrap items-start gap-3">
                <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl', style.icon)}>
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-extrabold text-navy-950">{a.title}</h3>
                    <Badge tone={style.badge}>{t(style.label)}</Badge>
                    <span className="text-[11px] font-bold text-forest-400">{a.timeLabel}</span>
                  </div>
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                    <AlertBlock label={t('alerts.happened')} text={a.message} />
                    <AlertBlock label={t('alerts.matters')} text={a.why} />
                    <AlertBlock label={t('alerts.action')} text={a.action} accent />
                  </div>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

function AlertBlock({ label, text, accent }: { label: string; text: string; accent?: boolean }) {
  return (
    <div className={cn('rounded-xl px-3.5 py-2.5', accent ? 'bg-brand-50 border border-brand-100' : 'bg-cream border border-forest-100')}>
      <p className="text-[10px] font-extrabold uppercase tracking-wider text-forest-400">{label}</p>
      <p className={cn('mt-1 text-sm font-semibold leading-relaxed', accent ? 'text-brand-800' : 'text-navy-900')}>{text}</p>
    </div>
  )
}
