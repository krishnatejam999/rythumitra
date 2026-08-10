import { FlaskConical, Info } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n } from '../i18n'
import { Badge, Card, SectionHeader } from '../components/ui'
import { HBarList } from '../components/Charts'
import type { NutrientLevel } from '../types'

const LEVEL_VALUE: Record<NutrientLevel, number> = { Low: 30, Normal: 62, Optimal: 88 }

export function NutrientsPage() {
  const { t } = useI18n()
  const { farm } = useApp()

  const items = [
    { key: 'nut.n' as const, level: farm.nutrients.nitrogen },
    { key: 'nut.p' as const, level: farm.nutrients.phosphorus },
    { key: 'nut.k' as const, level: farm.nutrients.potassium },
  ]

  return (
    <div className="animate-fadeUp">
      <SectionHeader title={t('nut.title')} sub={t('nut.sub')} />

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card className="p-6">
          <HBarList
            items={items.map((it) => ({
              label: t(it.key),
              value: LEVEL_VALUE[it.level],
              note: t(`nut.${it.level.toLowerCase()}`),
            }))}
            toneFor={(v) => (v >= 80 ? 'brand' : v >= 50 ? 'warn' : 'danger')}
          />
          <div className="mt-6 grid grid-cols-3 gap-3">
            {items.map((it) => (
              <div key={it.key} className="rounded-2xl border border-forest-100 bg-cream p-4 text-center">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-forest-400">{t(it.key)}</p>
                <Badge tone={it.level === 'Optimal' ? 'success' : it.level === 'Normal' ? 'warn' : 'danger'} className="mt-2">
                  {t(`nut.${it.level.toLowerCase()}`)}
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <p className="flex items-center gap-2 font-display text-base font-extrabold text-navy-950">
              <FlaskConical className="h-4.5 w-4.5 text-brand-600" />
              {t('nut.title')}
            </p>
            <p className="mt-2 flex items-start gap-2 rounded-xl border border-sun-200 bg-sun-50 p-3.5 text-sm font-semibold leading-relaxed text-sun-800">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              {t('nut.note')}
            </p>
          </Card>
          <Card className="border-dashed border-ai-200 bg-ai-50/40 p-5">
            <p className="text-sm font-semibold leading-relaxed text-ai-900">{t('nut.simulated')}</p>
          </Card>
        </div>
      </div>
    </div>
  )
}
