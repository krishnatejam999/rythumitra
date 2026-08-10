import { useState } from 'react'
import { HandCoins, Package, Plus, Trash2, TrendingUp } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n } from '../i18n'
import { api, formatMoney } from '../services/api'
import { useAsync } from '../hooks/useAsync'
import type { SaleItem } from '../types'
import { Button, Card, SectionHeader, Skeleton } from '../components/ui'

const UNITS = ['kg', 'quintal', 'tons', 'bags']

const fmtDate = (ts: number, lang: string) =>
  new Date(ts).toLocaleDateString(lang === 'en' ? 'en-IN' : lang, { day: 'numeric', month: 'short', year: 'numeric' })

export function SalesLog() {
  const { t, lang } = useI18n()
  const { farm, toast } = useApp()
  const { data: sales, loading, reload } = useAsync<SaleItem[]>(() => api.sales.list(farm.id), [farm.id])

  const [adding, setAdding] = useState(false)
  const [crop, setCrop] = useState(farm.crop)
  const [quantity, setQuantity] = useState('')
  const [unit, setUnit] = useState('kg')
  const [price, setPrice] = useState('')
  const [buyer, setBuyer] = useState('')
  const [date, setDate] = useState(() => {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })
  const [busy, setBusy] = useState(false)

  const totalRevenue = (sales ?? []).reduce((a, s) => a + s.quantity * s.pricePerUnit, 0)
  const totalQty = (sales ?? []).reduce((a, s) => a + s.quantity, 0)

  const add = async () => {
    const qty = Number(quantity)
    const pr = Number(price)
    if (!qty || qty <= 0 || !pr || pr <= 0 || busy) return
    setBusy(true)
    try {
      await api.sales.add(farm.id, { crop: crop.trim() || farm.crop, quantity: qty, unit, pricePerUnit: pr, buyer: buyer.trim(), dateAt: new Date(date).getTime() })
      setQuantity('')
      setPrice('')
      setBuyer('')
      setAdding(false)
      toast(t('sal.added'), 'success')
      reload()
    } catch {
      toast(t('sal.failed'), 'warn')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (id: string) => {
    try {
      await api.sales.remove(farm.id, id)
      toast(t('sal.deleted'), 'info')
      reload()
    } catch {
      toast(t('sal.failed'), 'warn')
    }
  }

  const inputCls =
    'h-11 w-full rounded-xl border border-forest-200 bg-cream px-3.5 text-sm font-semibold text-navy-950 outline-none transition focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-100'

  return (
    <div className="animate-fadeUp">
      <SectionHeader
        title={
          <span className="flex items-center gap-2">
            <HandCoins className="h-6 w-6 text-brand-600" />
            {t('sal.title')}
          </span>
        }
        sub={t('sal.sub', { farm: farm.name })}
        action={
          <Button size="sm" onClick={() => setAdding((v) => !v)}>
            <Plus className="h-4 w-4" /> {t('sal.add')}
          </Button>
        }
      />

      {/* summary */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="bg-gradient-to-br from-brand-500 to-brand-700 p-5 text-white">
          <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white/70">
            <TrendingUp className="h-3.5 w-3.5" /> {t('sal.totalRevenue')}
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold">{formatMoney(totalRevenue)}</p>
        </Card>
        <Card className="p-5">
          <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-forest-500">
            <Package className="h-3.5 w-3.5" /> {t('sal.totalQty')}
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold text-navy-950">
            {totalQty.toLocaleString(lang === 'en' ? 'en-IN' : lang)} <span className="text-sm text-forest-400">{t(`sal.units.${unit}`)}</span>
          </p>
        </Card>
        <Card className="p-5">
          <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-forest-500">{t('sal.entries')}</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-navy-950">{(sales ?? []).length}</p>
        </Card>
      </div>

      {/* add form */}
      {adding && (
        <Card className="mt-4 p-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <input value={crop} onChange={(e) => setCrop(e.target.value)} placeholder={t('sal.crop')} className={inputCls} />
            <input value={quantity} onChange={(e) => setQuantity(e.target.value.replace(/[^\d.]/g, ''))} inputMode="decimal" placeholder={t('sal.qty')} className={inputCls} />
            <select value={unit} onChange={(e) => setUnit(e.target.value)} className={inputCls}>
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {t(`sal.units.${u}`)}
                </option>
              ))}
            </select>
            <input value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ''))} inputMode="decimal" placeholder={t('sal.pricePer')} className={inputCls} />
            <input value={buyer} onChange={(e) => setBuyer(e.target.value)} placeholder={t('sal.buyer')} className={inputCls} />
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
          </div>
          <Button size="md" className="mt-3 w-full" onClick={() => void add()} loading={busy} disabled={!Number(quantity) || !Number(price)}>
            <Plus className="h-4 w-4" /> {t('cal.t.add')}
          </Button>
        </Card>
      )}

      {/* list */}
      <Card className="mt-4 p-5">
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : (sales ?? []).length === 0 ? (
          <p className="py-10 text-center text-sm font-semibold text-forest-500">{t('sal.noData')}</p>
        ) : (
          <div className="space-y-2">
            {(sales ?? []).map((s) => (
              <div key={s.id} className="flex items-center gap-3 rounded-2xl border border-forest-100 px-4 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-lg">{farm.emoji}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold text-navy-950">
                    {s.crop} · {s.quantity.toLocaleString(lang === 'en' ? 'en-IN' : lang)} {t(`sal.units.${s.unit}`)}
                  </p>
                  <p className="text-[11px] font-semibold text-forest-500">
                    {s.buyer || t('sal.mandi')} · {fmtDate(s.dateAt, lang)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-extrabold text-brand-700">{formatMoney(s.quantity * s.pricePerUnit)}</p>
                  <p className="text-[10px] font-semibold text-forest-400">
                    {formatMoney(s.pricePerUnit)}/{t(`sal.units.${s.unit}`)}
                  </p>
                </div>
                <button onClick={() => void remove(s.id)} className="rounded-lg p-1.5 text-forest-300 transition hover:bg-ember-50 hover:text-ember-600" aria-label={t('common.delete')}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
