import { useState } from 'react'
import { Check, ClipboardCheck, Lightbulb, Plus, Trash2 } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n } from '../i18n'
import { api } from '../services/api'
import { useAsync } from '../hooks/useAsync'
import type { TaskItem } from '../types'
import { Button, Card, SectionHeader, Skeleton } from '../components/ui'
import { cn } from '../lib/cn'

export function Checklist() {
  const { t } = useI18n()
  const { farm, toast } = useApp()
  const { data: tasks, loading, reload } = useAsync<TaskItem[]>(() => api.tasks.list(farm.id), [farm.id])

  const [title, setTitle] = useState('')
  const [zone, setZone] = useState('')
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState(false)

  const moistureLow = farm.soilMoisturePct < 60
  const suggestions: { key: string; vars?: Record<string, string> }[] = [
    { key: 'chk.sug.inspect', vars: { crop: farm.crop } },
    { key: 'chk.sug.weeds' },
    { key: 'chk.sug.record' },
    ...(moistureLow ? [{ key: 'chk.sug.irrigate' }] : []),
    ...(farm.daysToHarvest <= 30 ? [{ key: 'chk.sug.harvest', vars: { days: String(farm.daysToHarvest) } }] : []),
  ]

  const add = async (presetTitle?: string, presetZone?: string) => {
    const clean = (presetTitle ?? title).trim()
    if (!clean || busy) return
    setBusy(true)
    try {
      await api.tasks.add(farm.id, { title: clean, zone: presetZone ?? zone.trim(), dateAt: Date.now() })
      setTitle('')
      setZone('')
      setAdding(false)
      toast(t('chk.added'), 'success')
      reload()
    } catch {
      toast(t('chk.failed'), 'warn')
    } finally {
      setBusy(false)
    }
  }

  const toggle = async (task: TaskItem) => {
    try {
      await api.tasks.toggle(farm.id, task.id, !task.done)
      reload()
    } catch {
      toast(t('chk.failed'), 'warn')
    }
  }

  const remove = async (task: TaskItem) => {
    try {
      await api.tasks.remove(farm.id, task.id)
      toast(t('chk.deleted'), 'info')
      reload()
    } catch {
      toast(t('chk.failed'), 'warn')
    }
  }

  const inputCls =
    'h-11 w-full rounded-xl border border-forest-200 bg-cream px-3.5 text-sm font-semibold text-navy-950 outline-none transition focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-100'

  const doneCount = (tasks ?? []).filter((x) => x.done).length

  return (
    <div className="animate-fadeUp">
      <SectionHeader
        title={
          <span className="flex items-center gap-2">
            <ClipboardCheck className="h-6 w-6 text-brand-600" />
            {t('chk.title')}
          </span>
        }
        sub={`${farm.emoji} ${farm.name} — ${t('chk.sub')}`}
        action={
          <Button size="sm" onClick={() => setAdding((v) => !v)}>
            <Plus className="h-4 w-4" /> {t('chk.add')}
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* suggestions */}
        <Card className="h-fit p-5">
          <p className="mb-3 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-forest-500">
            <Lightbulb className="h-3.5 w-3.5 text-sun-500" /> {t('chk.suggestTitle')}
          </p>
          <div className="space-y-2.5">
            {suggestions.map((s) => (
              <div key={s.key} className="rounded-2xl border border-forest-100 bg-cream p-3.5">
                <p className="text-sm font-semibold leading-snug text-navy-900">{t(s.key, s.vars)}</p>
                <button
                  onClick={() => void add(t(s.key, s.vars), undefined)}
                  className="mt-2 flex items-center gap-1 text-[11px] font-extrabold text-brand-600 transition hover:text-brand-700"
                >
                  <Plus className="h-3 w-3" /> {t('chk.add')}
                </button>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-2xl bg-navy-950 p-4 text-white">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-white/50">{t('chk.progress')}</p>
            <p className="mt-1 font-display text-xl font-extrabold">
              {doneCount} <span className="text-sm text-white/50">/ {(tasks ?? []).length}</span>
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-400 to-ai-400 transition-all duration-700"
                style={{ width: `${((tasks?.length ?? 0) ? (doneCount / (tasks?.length ?? 1)) * 100 : 0)}%` }}
              />
            </div>
          </div>
        </Card>

        {/* tasks */}
        <div className="lg:col-span-2">
          {adding && (
            <Card className="mb-4 p-5">
              <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('chk.ph')} className={inputCls} />
                <input value={zone} onChange={(e) => setZone(e.target.value)} placeholder={t('chk.zone')} className={inputCls} />
              </div>
              <Button size="md" className="mt-3 w-full" onClick={() => void add()} loading={busy} disabled={!title.trim()}>
                <Plus className="h-4 w-4" /> {t('cal.t.add')}
              </Button>
            </Card>
          )}

          <Card className="p-5">
            {loading ? (
              <div className="space-y-2">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : (tasks ?? []).length === 0 ? (
              <p className="py-10 text-center text-sm font-semibold text-forest-500">{t('chk.noData')}</p>
            ) : (
              <div className="space-y-2">
                {(tasks ?? []).map((task) => (
                  <div key={task.id} className={cn('flex items-center gap-3 rounded-2xl border px-4 py-3', task.done ? 'border-forest-100 bg-cream opacity-60' : 'border-forest-100 bg-white')}>
                    <button
                      onClick={() => void toggle(task)}
                      className={cn(
                        'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition',
                        task.done ? 'border-brand-500 bg-brand-500 text-white' : 'border-forest-300 text-transparent hover:border-brand-400',
                      )}
                      aria-label={t('chk.done')}
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={cn('text-sm font-bold text-navy-950', task.done && 'line-through')}>{task.title}</p>
                      {task.zone && <p className="text-[11px] font-semibold text-forest-500">{task.zone}</p>}
                    </div>
                    <button onClick={() => void remove(task)} className="rounded-lg p-1.5 text-forest-300 transition hover:bg-ember-50 hover:text-ember-600" aria-label={t('common.delete')}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
