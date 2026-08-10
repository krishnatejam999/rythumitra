import { useState } from 'react'
import { AlertTriangle, Check, MapPin, Ruler, Sprout, Trash2 } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n, CROP_NAMES } from '../i18n'
import { CROPS, getCrop } from '../data/crops'
import type { Farm } from '../types'
import { Button, Modal } from './ui'
import { cn } from '../lib/cn'

export function FarmForm({
  farm,
  onClose,
  onSaved,
  embedded = false,
}: {
  farm?: Farm
  onClose: () => void
  onSaved?: (f: Farm) => void
  /** Render inline (inside a page) instead of as a modal overlay. */
  embedded?: boolean
}) {
  const { t, lang } = useI18n()
  const { createFarm, updateFarm, deleteFarm, toast } = useApp()
  const editing = !!farm
  const initialCrop = farm ? (getCrop(farm.crop.toLowerCase())?.id ?? 'tomato') : 'tomato'

  const [name, setName] = useState(farm?.name ?? '')
  const [cropId, setCropId] = useState(initialCrop)
  const [area, setArea] = useState(farm ? String(farm.areaAcres) : '1')
  const [district, setDistrict] = useState(farm?.district ?? '')
  const [state, setState] = useState(farm?.state ?? '')
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const inputCls =
    'h-12 w-full rounded-xl border border-forest-200 bg-cream px-4 text-sm font-semibold text-navy-950 outline-none transition placeholder:text-forest-300 focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-100'

  const save = async () => {
    if (busy) return
    const cleanName = name.trim() || (farm?.name ?? '')
    const acres = Math.max(0.5, Math.min(500, Number(area) || 1))
    setBusy(true)
    try {
      const f = editing
        ? await updateFarm(farm!.id, { name: cleanName, crop: cropId, areaAcres: acres, district: district.trim(), state: state.trim() })
        : await createFarm({ name: cleanName, crop: cropId, areaAcres: acres, district: district.trim(), state: state.trim() })
      toast(editing ? t('farm.saved') : t('farm.created'), 'success')
      onSaved?.(f)
      onClose()
    } catch {
      toast(t('farm.error'), 'warn')
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!farm || busy) return
    setBusy(true)
    try {
      await deleteFarm(farm.id)
      toast(t('farm.deleted'), 'success')
      onClose()
    } catch {
      toast(t('farm.error'), 'warn')
      setBusy(false)
    }
  }

  const body = (
    <div className="p-6 sm:p-7">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-md">
            <Sprout className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-extrabold tracking-tight text-navy-950">
              {editing ? t('farm.edit') : t('onboard.title')}
            </h2>
            <p className="text-xs font-semibold text-forest-500">{t('onboard.sub')}</p>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <label className="block">
            <span className="text-xs font-extrabold uppercase tracking-wider text-forest-500">{t('onboard.farmName')}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('onboard.farmNamePh')} className={cn(inputCls, 'mt-1.5')} />
          </label>

          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-forest-500">{t('onboard.crop')}</span>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CROPS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setCropId(c.id)}
                  className={cn(
                    'flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-bold transition',
                    cropId === c.id
                      ? 'border-brand-500 bg-brand-50 text-brand-800 ring-2 ring-brand-100'
                      : 'border-forest-200 bg-white text-navy-900 hover:border-brand-300',
                  )}
                >
                  <span className="text-lg">{c.emoji}</span>
                  <span className="min-w-0 flex-1 truncate">{CROP_NAMES[lang][c.id] ?? c.name}</span>
                  {cropId === c.id && <Check className="h-4 w-4 shrink-0 text-brand-600" />}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="text-xs font-extrabold uppercase tracking-wider text-forest-500">{t('onboard.area')}</span>
            <div className="relative mt-1.5">
              <Ruler className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-forest-400" />
              <input
                value={area}
                onChange={(e) => setArea(e.target.value.replace(/[^\d.]/g, ''))}
                inputMode="decimal"
                className={cn(inputCls, 'pl-10')}
              />
            </div>
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-extrabold uppercase tracking-wider text-forest-500">{t('onboard.district')}</span>
              <div className="relative mt-1.5">
                <MapPin className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-forest-400" />
                <input value={district} onChange={(e) => setDistrict(e.target.value)} placeholder={t('onboard.districtPh')} className={cn(inputCls, 'pl-10')} />
              </div>
            </label>
            <label className="block">
              <span className="text-xs font-extrabold uppercase tracking-wider text-forest-500">{t('onboard.state')}</span>
              <input value={state} onChange={(e) => setState(e.target.value)} placeholder={t('onboard.statePh')} className={cn(inputCls, 'mt-1.5')} />
            </label>
          </div>
        </div>

      <div className={cn('mt-7 flex flex-col-reverse gap-3', !embedded && 'sm:flex-row')}>
        {editing ? (
          confirmDelete ? (
            <div className="flex flex-1 flex-col gap-2 rounded-2xl border border-ember-200 bg-ember-50 p-3">
              <p className="flex items-center gap-2 text-sm font-bold text-ember-700">
                <AlertTriangle className="h-4 w-4" /> {t('farm.deleteConfirm', { name: farm?.name ?? '' })}
              </p>
              <div className="flex gap-2">
                <Button variant="danger" size="sm" onClick={() => void remove()} loading={busy}>
                  <Trash2 className="h-3.5 w-3.5" /> {t('farm.delete')}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                  {t('common.cancel')}
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="danger" size="md" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="h-4 w-4" /> {t('farm.delete')}
            </Button>
          )
        ) : null}
        <div className="flex flex-1 gap-3">
          <Button variant="outline" size="lg" className="flex-1" onClick={onClose} disabled={busy}>
            {t('common.cancel')}
          </Button>
          <Button size="lg" className="flex-1" onClick={() => void save()} loading={busy}>
            {editing ? t('common.save') : t('onboard.cta')}
          </Button>
        </div>
      </div>
    </div>
  )

  if (embedded) return body
  return <Modal open onClose={onClose}>{body}</Modal>
}
