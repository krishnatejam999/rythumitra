import { useMemo, useState } from 'react'
import { Calculator as CalcIcon, FlaskConical, Info, Package, Sprout } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n, CROP_NAMES } from '../i18n'
import { getCrop, CROPS } from '../data/crops'
import { Button, Card, SectionHeader } from '../components/ui'
import { cn } from '../lib/cn'

// Standard fertilizer product nutrient content (%):
const UREA_N = 46
const DAP_P = 46 // P2O5
const MOP_K = 60 // K2O

const round = (n: number) => Math.round(n * 10) / 10

export function Calculator() {
  const { t, lang } = useI18n()
  const { farm } = useApp()
  const initialCrop = getCrop(farm.crop.toLowerCase())?.id ?? 'tomato'

  const [cropId, setCropId] = useState(initialCrop)
  const [area, setArea] = useState(String(farm.areaAcres || 1))

  const profile = getCrop(cropId)
  const acres = Math.max(0, Number(area) || 0)

  const result = useMemo(() => {
    if (!profile || acres <= 0) return null
    const seed = round(acres * profile.seedRatePerAcre)
    const n = round(acres * profile.fertilizerPerAcreKg.N)
    const p = round(acres * profile.fertilizerPerAcreKg.P)
    const k = round(acres * profile.fertilizerPerAcreKg.K)
    return {
      seed,
      seedUnit: profile.seedUnit,
      npk: { n, p, k },
      products: {
        urea: round(n / (UREA_N / 100)),
        dap: round(p / (DAP_P / 100)),
        mop: round(k / (MOP_K / 100)),
      },
      yieldRange: profile.yieldRangeTonsPerAcre,
    }
  }, [profile, acres])

  const inputCls =
    'h-12 w-full rounded-xl border border-forest-200 bg-cream px-4 text-sm font-semibold text-navy-950 outline-none transition focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-100'

  return (
    <div className="animate-fadeUp">
      <SectionHeader
        title={
          <span className="flex items-center gap-2">
            <CalcIcon className="h-6 w-6 text-brand-600" />
            {t('calc.title')}
          </span>
        }
        sub={t('calc.sub', { crop: `${farm.emoji} ${farm.crop}` })}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* inputs */}
        <Card className="h-fit p-6">
          <p className="mb-3 text-[11px] font-extrabold uppercase tracking-wider text-forest-500">{t('calc.inputs')}</p>
          <label className="block">
            <span className="text-xs font-extrabold uppercase tracking-wider text-forest-500">{t('onboard.crop')}</span>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CROPS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setCropId(c.id)}
                  className={cn(
                    'flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition',
                    cropId === c.id ? 'border-brand-500 bg-brand-50 text-brand-800 ring-2 ring-brand-100' : 'border-forest-200 bg-white text-navy-900 hover:border-brand-300',
                  )}
                >
                  <span className="text-base">{c.emoji}</span>
                  <span className="truncate">{CROP_NAMES[lang][c.id] ?? c.name}</span>
                </button>
              ))}
            </div>
          </label>

          <label className="mt-4 block">
            <span className="text-xs font-extrabold uppercase tracking-wider text-forest-500">{t('calc.area')}</span>
            <input value={area} onChange={(e) => setArea(e.target.value.replace(/[^\d.]/g, ''))} inputMode="decimal" className={cn(inputCls, 'mt-1.5')} />
          </label>

          <Button size="lg" className="mt-5 w-full" onClick={() => setArea((v) => v)}>
            <CalcIcon className="h-4 w-4" /> {t('calc.calc')}
          </Button>

          <div className="mt-5 flex items-start gap-2 rounded-2xl bg-ai-50 p-3.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-ai-500" />
            <p className="text-[11px] font-semibold leading-relaxed text-ai-900">
              {t('calc.hint', { crop: profile?.name ?? '' })}
            </p>
          </div>
        </Card>

        {/* results */}
        <div className="space-y-6">
          {!result ? (
            <Card className="flex h-64 items-center justify-center p-6">
              <p className="text-sm font-semibold text-forest-500">{t('calc.enterArea')}</p>
            </Card>
          ) : (
            <>
              <Card className="p-6">
                <p className="mb-3 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-forest-500">
                  <Package className="h-3.5 w-3.5 text-brand-500" /> {t('calc.seed')}
                </p>
                <div className="flex items-end justify-between rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 p-5 text-white">
                  <div>
                    <p className="font-display text-4xl font-extrabold">{result.seed.toLocaleString(lang === 'en' ? 'en-IN' : lang)}</p>
                    <p className="text-sm font-bold text-white/70">
                      {result.seedUnit} · {t('calc.perAcre')}: {round(profile?.seedRatePerAcre ?? 0)} {profile?.seedUnit}
                    </p>
                  </div>
                  <Sprout className="h-10 w-10 text-white/40" />
                </div>
              </Card>

              <Card className="p-6">
                <p className="mb-3 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-forest-500">
                  <FlaskConical className="h-3.5 w-3.5 text-ai-500" /> {t('calc.fert')}
                </p>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: t('calc.n'), value: result.npk.n, tone: 'from-brand-400 to-brand-600' },
                    { label: t('calc.p'), value: result.npk.p, tone: 'from-ai-400 to-ai-600' },
                    { label: t('calc.k'), value: result.npk.k, tone: 'from-sun-400 to-sun-600' },
                  ].map((x) => (
                    <div key={x.label} className={cn('rounded-2xl bg-gradient-to-br p-4 text-white', x.tone)}>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/70">{x.label}</p>
                      <p className="mt-1 font-display text-2xl font-extrabold">{x.value}</p>
                      <p className="text-[10px] font-bold text-white/60">kg</p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 space-y-2">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-forest-500">{t('calc.products')}</p>
                  {[
                    { label: t('calc.urea'), value: result.products.urea, note: '46% N' },
                    { label: t('calc.dap'), value: result.products.dap, note: '46% P₂O₅' },
                    { label: t('calc.mop'), value: result.products.mop, note: '60% K₂O' },
                  ].map((x) => (
                    <div key={x.label} className="flex items-center justify-between rounded-xl border border-forest-100 bg-cream px-4 py-2.5">
                      <span className="text-sm font-bold text-navy-950">
                        {x.label} <span className="text-[10px] font-semibold text-forest-400">({x.note})</span>
                      </span>
                      <span className="font-display text-lg font-extrabold text-navy-950">
                        {x.value.toLocaleString(lang === 'en' ? 'en-IN' : lang)} <span className="text-xs font-bold text-forest-400">kg</span>
                      </span>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[11px] font-semibold text-forest-400">{t('calc.productNote')}</p>
              </Card>

              <Card className="p-5">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-forest-500">{t('calc.yieldRef')}</p>
                <p className="mt-1.5 text-sm font-semibold text-navy-900">
                  {profile?.name}: {result.yieldRange[0]}–{result.yieldRange[1]} {t('yield.tons')} / {t('farms.unit')}
                </p>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
