import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Bug,
  Droplets,
  FlaskConical,
  Microscope,
  Search,
  ShieldQuestion,
  Sprout,
  Wheat,
  X,
} from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n, CROP_NAMES } from '../i18n'
import { Badge, Card, SectionHeader } from '../components/ui'
import { getCareEntries } from '../data/care'
import type { CareCategory } from '../data/care'
import { cn } from '../lib/cn'

const CATEGORY_META: Record<CareCategory, { key: string; icon: typeof Bug; tone: string }> = {
  fungal: { key: 'care.cat.fungal', icon: Microscope, tone: 'bg-ai-100 text-ai-700 border-ai-200' },
  bacterial: { key: 'care.cat.bacterial', icon: FlaskConical, tone: 'bg-navy-100 text-navy-800 border-navy-200' },
  viral: { key: 'care.cat.viral', icon: Bug, tone: 'bg-ember-100 text-ember-700 border-ember-200' },
  pest: { key: 'care.cat.pest', icon: Bug, tone: 'bg-sun-100 text-sun-700 border-sun-200' },
  nutrient: { key: 'care.cat.nutrient', icon: Sprout, tone: 'bg-brand-100 text-brand-800 border-brand-200' },
  water: { key: 'care.cat.water', icon: Droplets, tone: 'bg-ai-100 text-ai-800 border-ai-200' },
}

const ALL_CROPS = ['tomato', 'rice', 'cotton', 'wheat', 'sugarcane', 'chili', 'potato']

export function CareLibrary() {
  const { t, lang } = useI18n()
  const { farm } = useApp()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CareCategory | 'all'>('all')
  const [crop, setCrop] = useState<string>('all')

  const entries = useMemo(() => getCareEntries(lang), [lang])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return entries.filter((e) => {
      if (category !== 'all' && e.category !== category) return false
      if (crop !== 'all' && !e.crops.includes(crop)) return false
      if (q) {
        const hay = [e.name, ...e.symptoms, ...e.causes, ...e.solutions].join(' ').toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [entries, query, category, crop])

  const crops = useMemo(() => {
    const set = new Set<string>()
    entries.forEach((e) => e.crops.forEach((c) => set.add(c)))
    return ALL_CROPS.filter((c) => set.has(c))
  }, [entries])

  const section = (title: string, items: string[], tone: string) =>
    items.length > 0 && (
      <div className="mt-4">
        <p className={cn('flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider', tone)}>{title}</p>
        <ul className="mt-1.5 space-y-1.5">
          {items.map((s, i) => (
            <li key={i} className="flex items-start gap-2 text-sm leading-relaxed text-navy-800">
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-60" />
              {s}
            </li>
          ))}
        </ul>
      </div>
    )

  return (
    <div className="animate-fadeUp">
      <SectionHeader
        title={t('care.title')}
        sub={t('care.sub')}
        action={<Badge tone="info">{t('care.reference')}</Badge>}
      />

      {/* controls */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-forest-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('care.search')}
              className="w-full rounded-xl border border-forest-200 bg-white py-2.5 pl-10 pr-9 text-sm font-semibold text-navy-950 outline-none transition placeholder:font-medium placeholder:text-forest-400 focus:border-brand-400 focus:ring-4 focus:ring-brand-100"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-forest-400 transition hover:bg-forest-100"
                aria-label={t('common.close')}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'fungal', 'bacterial', 'viral', 'pest', 'nutrient', 'water'] as const).map((c) => {
              const Icon = c === 'all' ? ShieldQuestion : CATEGORY_META[c].icon
              return (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={cn(
                    'flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all',
                    category === c
                      ? 'border-brand-500 bg-brand-600 text-white shadow-md shadow-brand-600/25'
                      : 'border-forest-200 bg-white text-forest-700 hover:border-brand-300 hover:bg-brand-50',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {c === 'all' ? t('care.all') : t(`care.cat.${c}`)}
                </button>
              )
            })}
          </div>
        </div>

        {/* crop chips */}
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-forest-50 pt-3">
          <button
            onClick={() => setCrop('all')}
            className={cn(
              'flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all',
              crop === 'all'
                ? 'border-navy-700 bg-navy-900 text-white'
                : 'border-forest-200 bg-white text-forest-700 hover:border-navy-300',
            )}
          >
            <Wheat className="h-3.5 w-3.5" />
            {t('care.allCrops')}
          </button>
          {crops.map((c) => (
            <button
              key={c}
              onClick={() => setCrop(crop === c ? 'all' : c)}
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs font-bold transition-all',
                crop === c ? 'border-navy-700 bg-navy-900 text-white' : 'border-forest-200 bg-white text-forest-700 hover:border-navy-300',
              )}
            >
              {CROP_NAMES[lang][c] ?? c}
            </button>
          ))}
        </div>
      </Card>

      {/* highlight: problems relevant to the current farm crop */}
      <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-brand-200 bg-brand-50/70 p-3.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
        <p className="text-xs font-semibold leading-relaxed text-brand-900">
          {t('care.farmHint', { crop: CROP_NAMES[lang][farm.id] ?? farm.crop })}{' '}
          <button onClick={() => setCrop(farm.id)} className="underline underline-offset-2 transition hover:text-brand-700">
            {t('care.showCrop')}
          </button>
        </p>
      </div>

      {/* results */}
      {filtered.length === 0 ? (
        <Card className="mt-6 p-10 text-center">
          <Search className="mx-auto h-8 w-8 text-forest-300" />
          <p className="mt-3 text-sm font-bold text-navy-950">{t('care.empty')}</p>
          <p className="mt-1 text-xs text-forest-500">{t('care.emptyHint')}</p>
        </Card>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {filtered.map((e) => {
            const meta = CATEGORY_META[e.category]
            return (
              <Card key={e.id} className="flex flex-col p-5 transition-shadow hover:shadow-soft">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-extrabold tracking-tight text-navy-950">{e.name}</h3>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {e.crops.map((c) => (
                        <span key={c} className="rounded-full bg-forest-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-forest-600">
                          {CROP_NAMES[lang][c] ?? c}
                        </span>
                      ))}
                    </div>
                  </div>
                  <span className={cn('flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide', meta.tone)}>
                    <meta.icon className="h-3.5 w-3.5" />
                    {t(`care.cat.${e.category}`)}
                  </span>
                </div>

                {section(t('care.symptoms'), e.symptoms, 'text-ember-600')}
                {section(t('care.causes'), e.causes, 'text-sun-600')}
                {section(t('care.solutions'), e.solutions, 'text-brand-600')}
                {section(t('care.monitor'), e.monitor, 'text-navy-500')}

                <div className="mt-auto pt-4">
                  <p className="rounded-xl bg-cream px-3 py-2 text-[11px] font-semibold leading-relaxed text-forest-600">{t('care.consult')}</p>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
