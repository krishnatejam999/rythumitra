import { useApp } from '../store/AppStore'
import { useI18n } from '../i18n'
import { Modal } from './ui'
import { Gauge, HBarList } from './Charts'

export function HealthScoreModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { farm } = useApp()
  const { t } = useI18n()

  return (
    <Modal open={open} onClose={onClose} wide>
      <div className="p-6 sm:p-8">
        <h3 className="font-display text-xl font-extrabold tracking-tight text-navy-950">{t('health.title')}</h3>
        <p className="mt-1 text-sm text-forest-600">{t('health.sub')}</p>

        <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
          <Gauge value={farm.healthScore} label={`${farm.healthScore}`} sublabel="/ 100" size={170} />
          <div className="w-full flex-1">
            <HBarList
              items={[
                { label: t('health.crop'), value: farm.healthBreakdown.crop },
                { label: t('health.water'), value: farm.healthBreakdown.water },
                { label: t('health.disease'), value: farm.healthBreakdown.disease },
                { label: t('health.weather'), value: farm.healthBreakdown.weather },
                { label: t('health.nutrient'), value: farm.healthBreakdown.nutrient },
              ]}
            />
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-brand-100 bg-brand-50/60 p-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-brand-700">{t('health.how')}</p>
          <p className="mt-2 text-sm leading-relaxed text-forest-700">{t('health.explain')}</p>
        </div>

        <ul className="mt-4 space-y-2">
          {['health.p1', 'health.p2', 'health.p3', 'health.p4', 'health.p5'].map((k, i) => (
            <li key={i} className="flex items-start gap-2 text-sm font-semibold text-navy-900">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
              {t(k)}
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  )
}
