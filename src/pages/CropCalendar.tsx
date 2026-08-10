import { useMemo, useState } from 'react'
import { Bell, CalendarDays, Check, CheckCircle2, Clock, Lightbulb, Plus, Trash2 } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n } from '../i18n'
import { api } from '../services/api'
import { useAsync } from '../hooks/useAsync'
import { getCrop } from '../data/crops'
import type { ReminderItem } from '../types'
import { Badge, Button, Card, SectionHeader, Skeleton } from '../components/ui'
import { cn } from '../lib/cn'

const TYPES: { value: ReminderItem['type']; key: string; tone: 'success' | 'info' | 'warn' | 'navy' | 'neutral' }[] = [
  { value: 'fertilize', key: 'cal.types.fertilize', tone: 'success' },
  { value: 'irrigate', key: 'cal.types.irrigate', tone: 'info' },
  { value: 'pest', key: 'cal.types.pest', tone: 'warn' },
  { value: 'harvest', key: 'cal.types.harvest', tone: 'navy' },
  { value: 'general', key: 'cal.types.general', tone: 'neutral' },
]

const fmtDate = (ts: number, lang: string) =>
  new Date(ts).toLocaleDateString(lang === 'en' ? 'en-IN' : lang, { day: 'numeric', month: 'short' })

export function CropCalendar() {
  const { t, lang } = useI18n()
  const { farm, toast } = useApp()
  const { data: reminders, loading, reload } = useAsync<ReminderItem[]>(() => api.reminders.list(farm.id), [farm.id])

  const [title, setTitle] = useState('')
  const [due, setDue] = useState(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })
  const [type, setType] = useState<ReminderItem['type']>('general')
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState(false)

  const profile = getCrop(farm.crop.toLowerCase())
  const now = Date.now()
  const today = new Date().toDateString()

  const groups = useMemo(() => {
    const list = reminders ?? []
    return {
      today: list.filter((r) => !r.done && new Date(r.dueAt).toDateString() === today),
      upcoming: list.filter((r) => !r.done && r.dueAt >= now && new Date(r.dueAt).toDateString() !== today).sort((a, b) => a.dueAt - b.dueAt),
      past: list.filter((r) => !r.done && r.dueAt < now).sort((a, b) => b.dueAt - a.dueAt),
      done: list.filter((r) => r.done).sort((a, b) => b.dueAt - a.dueAt),
    }
  }, [reminders, now, today])

  const add = async () => {
    const clean = title.trim()
    if (!clean || busy) return
    setBusy(true)
    try {
      await api.reminders.add(farm.id, { title: clean, dueAt: new Date(due).getTime(), type })
      setTitle('')
      setAdding(false)
      toast(t('cal.reminderAdded'), 'success')
      reload()
    } catch {
      toast(t('cal.addFailed'), 'warn')
    } finally {
      setBusy(false)
    }
  }

  const toggle = async (r: ReminderItem) => {
    try {
      await api.reminders.toggle(farm.id, r.id, !r.done)
      reload()
    } catch {
      toast(t('cal.addFailed'), 'warn')
    }
  }

  const remove = async (r: ReminderItem) => {
    try {
      await api.reminders.remove(farm.id, r.id)
      toast(t('cal.reminderDeleted'), 'info')
      reload()
    } catch {
      toast(t('cal.addFailed'), 'warn')
    }
  }

  const typeInfo = (v: ReminderItem['type']) => TYPES.find((x) => x.value === v) ?? TYPES[4]

  const tips = [
    { key: 'cal.tip.irrigate', icon: '💧' },
    { key: 'cal.tip.inspect', icon: '🔍' },
    { key: 'cal.tip.weeds', icon: '🌿' },
    { key: 'cal.tip.record', icon: '📝' },
    ...(farm.daysToHarvest <= 30 ? [{ key: 'cal.tip.harvest', icon: '🌾' }] : []),
    ...(farm.nutrients.nitrogen === 'Low' ? [{ key: 'cal.tip.nutrient', icon: '🧪' }] : []),
  ]

  const inputCls =
    'h-11 w-full rounded-xl border border-forest-200 bg-cream px-3.5 text-sm font-semibold text-navy-950 outline-none transition focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-100'

  return (
    <div className="animate-fadeUp">
      <SectionHeader
        title={
          <span className="flex items-center gap-2">
            <CalendarDays className="h-6 w-6 text-brand-600" />
            {t('cal.title')}
          </span>
        }
        sub={t('cal.sub', { crop: `${farm.emoji} ${farm.crop}` })}
        action={
          <Button size="sm" onClick={() => setAdding((v) => !v)}>
            <Plus className="h-4 w-4" /> {t('cal.add')}
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* left: stage + suggestions */}
        <div className="space-y-6">
          <Card className="p-5">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-forest-500">{t('cal.stage')}</p>
            <div className="mt-3 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-100 text-xl">{farm.emoji}</span>
              <div>
                <p className="font-display text-lg font-extrabold text-navy-950">{farm.growthStage}</p>
                <p className="text-xs font-semibold text-forest-500">
                  {farm.crop} · {profile?.stages.length ?? 0} {t('cal.stages')}
                </p>
              </div>
            </div>
            <div className="mt-4 space-y-1.5">
              {profile?.stages.map((s, i) => (
                <div key={s} className="flex items-center gap-2">
                  <span className={cn('h-2 w-2 rounded-full', s === farm.growthStage ? 'bg-brand-500' : i < (profile.stages.indexOf(farm.growthStage) || 0) ? 'bg-brand-300' : 'bg-forest-200')} />
                  <span className={cn('text-xs font-bold', s === farm.growthStage ? 'text-brand-700' : 'text-forest-600')}>{s}</span>
                  {s === farm.growthStage && <Badge tone="brand">{t('cal.today')}</Badge>}
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-navy-950 px-4 py-3 text-white">
              <span className="flex items-center gap-2 text-xs font-bold text-white/70">
                <Clock className="h-4 w-4 text-ai-300" /> {t('cal.harvest')}
              </span>
              <span className="font-display text-lg font-extrabold">{farm.daysToHarvest} {t('cal.days')}</span>
            </div>
          </Card>

          <Card className="p-5">
            <p className="mb-3 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-forest-500">
              <Lightbulb className="h-3.5 w-3.5 text-sun-500" /> {t('cal.suggest')}
            </p>
            <div className="space-y-2.5">
              {tips.map((tip) => (
                <div key={tip.key} className="flex items-start gap-2.5 rounded-xl border border-forest-100 bg-cream px-3.5 py-2.5">
                  <span className="text-base">{tip.icon}</span>
                  <p className="text-sm font-semibold leading-snug text-navy-900">
                    {t(tip.key, { crop: farm.crop, days: String(farm.daysToHarvest) })}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* right: reminders */}
        <div className="lg:col-span-2">
          {adding && (
            <Card className="mb-4 p-5">
              <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
                <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('cal.titlePh')} className={inputCls} />
                <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={inputCls} />
                <select value={type} onChange={(e) => setType(e.target.value as ReminderItem['type'])} className={inputCls}>
                  {TYPES.map((x) => (
                    <option key={x.value} value={x.value}>
                      {t(x.key)}
                    </option>
                  ))}
                </select>
              </div>
              <Button size="md" className="mt-3 w-full" onClick={() => void add()} loading={busy} disabled={!title.trim()}>
                <Plus className="h-4 w-4" /> {t('cal.t.add')}
              </Button>
            </Card>
          )}

          <Card className="p-5">
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : (reminders?.length ?? 0) === 0 ? (
              <div className="py-10 text-center">
                <Bell className="mx-auto h-10 w-10 text-forest-300" />
                <p className="mt-3 text-sm font-bold text-navy-950">{t('cal.noReminders')}</p>
                <Button size="sm" className="mt-4" onClick={() => setAdding(true)}>
                  <Plus className="h-4 w-4" /> {t('cal.add')}
                </Button>
              </div>
            ) : (
              <div className="space-y-5">
                {(['today', 'upcoming', 'past', 'done'] as const).map((g) =>
                  groups[g].length > 0 ? (
                    <div key={g}>
                      <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-forest-500">
                        {g === 'today' ? t('cal.today') : g === 'upcoming' ? t('cal.upcoming') : g === 'past' ? t('cal.past') : t('cal.done')}
                      </p>
                      <div className="space-y-2">
                        {groups[g].map((r) => {
                          const ti = typeInfo(r.type)
                          return (
                            <div
                              key={r.id}
                              className={cn('flex items-center gap-3 rounded-2xl border px-4 py-3', r.done ? 'border-forest-100 bg-cream opacity-60' : 'border-forest-100 bg-white')}
                            >
                              <button
                                onClick={() => void toggle(r)}
                                className={cn(
                                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition',
                                  r.done ? 'border-brand-500 bg-brand-500 text-white' : 'border-forest-300 text-transparent hover:border-brand-400',
                                )}
                                aria-label={t('cal.done')}
                              >
                                <Check className="h-4 w-4" />
                              </button>
                              <div className="min-w-0 flex-1">
                                <p className={cn('truncate text-sm font-bold text-navy-950', r.done && 'line-through')}>{r.title}</p>
                                <p className="text-[11px] font-semibold text-forest-500">{fmtDate(r.dueAt, lang)}</p>
                              </div>
                              <Badge tone={ti.tone}>{t(ti.key)}</Badge>
                              <button onClick={() => void remove(r)} className="rounded-lg p-1.5 text-forest-300 transition hover:bg-ember-50 hover:text-ember-600" aria-label={t('common.delete')}>
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ) : null,
                )}
                {groups.today.length === 0 && groups.upcoming.length === 0 && groups.past.length === 0 && groups.done.length === 0 && (
                  <div className="py-8 text-center">
                    <CheckCircle2 className="mx-auto h-9 w-9 text-brand-400" />
                    <p className="mt-2 text-sm font-bold text-navy-950">{t('cal.empty')}</p>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
