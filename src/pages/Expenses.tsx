import { useState } from 'react'
import { ArrowDownRight, ArrowUpRight, IndianRupee, Plus, Trash2, Wallet } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n } from '../i18n'
import { api, formatMoney } from '../services/api'
import { useAsync } from '../hooks/useAsync'
import type { ExpenseItem, IncomeItem } from '../types'
import { Button, Card, SectionHeader, Skeleton } from '../components/ui'
import { cn } from '../lib/cn'

const EXP_CATEGORIES = ['seed', 'fertilizer', 'pesticide', 'labor', 'irrigation', 'machinery', 'transport', 'other']
const INC_CATEGORIES = ['sales', 'other']

const fmtDate = (ts: number, lang: string) =>
  new Date(ts).toLocaleDateString(lang === 'en' ? 'en-IN' : lang, { day: 'numeric', month: 'short', year: 'numeric' })

export function Expenses() {
  const { t, lang } = useI18n()
  const { farm, toast } = useApp()
  const { data: expenses, loading, reload: reloadExp } = useAsync<ExpenseItem[]>(() => api.expenses.list(farm.id), [farm.id])
  const { data: income, loading: loadingInc, reload: reloadInc } = useAsync<IncomeItem[]>(() => api.income.list(farm.id), [farm.id])

  const [mode, setMode] = useState<'expense' | 'income'>('expense')
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('seed')
  const [date, setDate] = useState(() => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState(false)

  const totalExpense = (expenses ?? []).reduce((a, e) => a + e.amount, 0)
  const totalIncome = (income ?? []).reduce((a, e) => a + e.amount, 0)
  const net = totalIncome - totalExpense
  const loadingAny = loading || loadingInc

  const add = async () => {
    const clean = title.trim()
    const amt = Number(amount)
    if (!clean || !amt || amt <= 0 || busy) return
    setBusy(true)
    try {
      if (mode === 'expense') {
        await api.expenses.add(farm.id, { title: clean, amount: amt, category, dateAt: new Date(date).getTime() })
        reloadExp()
      } else {
        await api.income.add(farm.id, { title: clean, amount: amt, category, dateAt: new Date(date).getTime() })
        reloadInc()
      }
      setTitle('')
      setAmount('')
      setAdding(false)
      toast(t('exp.added'), 'success')
    } catch {
      toast(t('exp.failed'), 'warn')
    } finally {
      setBusy(false)
    }
  }

  const removeExp = async (id: string) => {
    try {
      await api.expenses.remove(farm.id, id)
      reloadExp()
    } catch {
      toast(t('exp.failed'), 'warn')
    }
  }
  const removeInc = async (id: string) => {
    try {
      await api.income.remove(farm.id, id)
      reloadInc()
    } catch {
      toast(t('exp.failed'), 'warn')
    }
  }

  const inputCls =
    'h-11 w-full rounded-xl border border-forest-200 bg-cream px-3.5 text-sm font-semibold text-navy-950 outline-none transition focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-100'

  const cats = mode === 'expense' ? EXP_CATEGORIES : INC_CATEGORIES

  return (
    <div className="animate-fadeUp">
      <SectionHeader
        title={
          <span className="flex items-center gap-2">
            <Wallet className="h-6 w-6 text-brand-600" />
            {t('exp.title')}
          </span>
        }
        sub={t('exp.sub', { farm: farm.name })}
        action={
          <Button size="sm" onClick={() => setAdding((v) => !v)}>
            <Plus className="h-4 w-4" /> {t('exp.addExpense')}
          </Button>
        }
      />

      {/* summary */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-5">
          <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-forest-500">
            <ArrowUpRight className="h-3.5 w-3.5 text-brand-500" /> {t('exp.totalIncome')}
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold text-brand-700">{formatMoney(totalIncome)}</p>
        </Card>
        <Card className="p-5">
          <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-forest-500">
            <ArrowDownRight className="h-3.5 w-3.5 text-ember-500" /> {t('exp.totalExpense')}
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold text-ember-600">{formatMoney(totalExpense)}</p>
        </Card>
        <Card className={cn('p-5', net >= 0 ? 'bg-gradient-to-br from-brand-500 to-brand-700 text-white' : 'bg-gradient-to-br from-ember-500 to-ember-600 text-white')}>
          <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white/70">
            <IndianRupee className="h-3.5 w-3.5" /> {t('exp.net')}
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold">{formatMoney(net)}</p>
        </Card>
      </div>

      {/* add form */}
      {adding && (
        <Card className="mt-4 p-5">
          <div className="mb-3 flex rounded-2xl bg-forest-50 p-1">
            <button
              onClick={() => setMode('expense')}
              className={cn('flex-1 rounded-xl px-3 py-2 text-sm font-extrabold transition', mode === 'expense' ? 'bg-white text-ember-600 shadow' : 'text-forest-600')}
            >
              {t('exp.addExpense')}
            </button>
            <button
              onClick={() => setMode('income')}
              className={cn('flex-1 rounded-xl px-3 py-2 text-sm font-extrabold transition', mode === 'income' ? 'bg-white text-brand-700 shadow' : 'text-forest-600')}
            >
              {t('exp.addIncome')}
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto]">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('exp.note')} className={inputCls} />
            <input value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} inputMode="decimal" placeholder={t('exp.amount')} className={inputCls} />
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
              {cats.map((c) => (
                <option key={c} value={c}>
                  {t(`exp.types.${c}`)}
                </option>
              ))}
            </select>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
          </div>
          <Button size="md" className="mt-3 w-full" onClick={() => void add()} loading={busy} disabled={!title.trim() || !Number(amount)}>
            <Plus className="h-4 w-4" /> {t('cal.t.add')}
          </Button>
        </Card>
      )}

      {/* lists */}
      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <p className="mb-3 text-[11px] font-extrabold uppercase tracking-wider text-ember-600">{t('exp.addExpense')}</p>
          {loadingAny ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : (expenses ?? []).length === 0 ? (
            <p className="py-8 text-center text-sm font-semibold text-forest-500">{t('exp.noData')}</p>
          ) : (
            <div className="space-y-2">
              {(expenses ?? []).map((e) => (
                <div key={e.id} className="flex items-center gap-3 rounded-xl border border-forest-100 px-3.5 py-2.5">
                  <span className="h-8 w-1 shrink-0 rounded-full bg-ember-400" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-navy-950">{e.title || t(`exp.types.${e.category}`)}</p>
                    <p className="text-[11px] font-semibold text-forest-500">
                      {t(`exp.types.${e.category}`)} · {fmtDate(e.dateAt, lang)}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-ember-600">−{formatMoney(e.amount)}</span>
                  <button onClick={() => void removeExp(e.id)} className="rounded-lg p-1.5 text-forest-300 transition hover:bg-ember-50 hover:text-ember-600" aria-label={t('common.delete')}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <p className="mb-3 text-[11px] font-extrabold uppercase tracking-wider text-brand-600">{t('exp.addIncome')}</p>
          {loadingAny ? (
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : (income ?? []).length === 0 ? (
            <p className="py-8 text-center text-sm font-semibold text-forest-500">{t('exp.noData')}</p>
          ) : (
            <div className="space-y-2">
              {(income ?? []).map((e) => (
                <div key={e.id} className="flex items-center gap-3 rounded-xl border border-forest-100 px-3.5 py-2.5">
                  <span className="h-8 w-1 shrink-0 rounded-full bg-brand-400" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-navy-950">{e.title || t(`exp.types.${e.category}`)}</p>
                    <p className="text-[11px] font-semibold text-forest-500">
                      {t(`exp.types.${e.category}`)} · {fmtDate(e.dateAt, lang)}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-brand-700">+{formatMoney(e.amount)}</span>
                  <button onClick={() => void removeInc(e.id)} className="rounded-lg p-1.5 text-forest-300 transition hover:bg-ember-50 hover:text-ember-600" aria-label={t('common.delete')}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
