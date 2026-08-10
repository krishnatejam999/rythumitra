import { CheckCircle2, Info, MessageCircleQuestion } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n } from '../i18n'
import { Badge, Card, SectionHeader } from '../components/ui'
import { getSchemes } from '../data/schemes'
import { cn } from '../lib/cn'

export function SchemesPage() {
  const { t, lang } = useI18n()
  const { navigate } = useApp()
  const schemes = getSchemes(lang)

  const list = (title: string, items: string[], Icon: typeof CheckCircle2, cls: string) => (
    <div className="mt-4">
      <p className={cn('text-[11px] font-extrabold uppercase tracking-wider', cls)}>{title}</p>
      <ul className="mt-2 space-y-2">
        {items.map((s, i) => (
          <li key={i} className="flex items-start gap-2 text-sm leading-relaxed text-navy-800">
            <Icon className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{s}</span>
          </li>
        ))}
      </ul>
    </div>
  )

  return (
    <div className="animate-fadeUp">
      <SectionHeader
        title={t('schemes.title')}
        sub={t('schemes.sub')}
        action={<Badge tone="brand">{t('schemes.official')}</Badge>}
      />

      <div className="grid gap-5 md:grid-cols-2">
        {schemes.map((s, idx) => (
          <Card key={s.id} className={cn('flex flex-col p-6', idx === 0 && 'md:col-span-2')}>
            <div className="flex items-start gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 text-2xl shadow-lg shadow-brand-600/20">
                {s.emoji}
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-xl font-extrabold tracking-tight text-navy-950">{s.name}</h3>
                <p className="mt-0.5 text-sm font-semibold text-brand-600">{s.tagline}</p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-brand-100 bg-brand-50/60 p-4">
              <p className="text-sm font-semibold leading-relaxed text-navy-900">{s.benefit}</p>
            </div>

            {list(t('schemes.eligibility'), s.eligibility, CheckCircle2, 'text-forest-600')}
            {list(t('schemes.how'), s.how, CheckCircle2, 'text-ai-700')}

            <div className="mt-auto pt-4">
              <p className="flex items-start gap-2 rounded-xl bg-cream px-3 py-2.5 text-[11px] font-semibold leading-relaxed text-forest-600">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ai-500" />
                {s.note}
              </p>
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-forest-100 bg-white p-5">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-ai-500" />
        <div className="text-sm leading-relaxed text-forest-700">
          <p className="font-bold text-navy-950">{t('schemes.footerTitle')}</p>
          <p className="mt-1">{t('schemes.footerBody')}</p>
          <button
            onClick={() => navigate('copilot')}
            className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-navy-800"
          >
            <MessageCircleQuestion className="h-3.5 w-3.5" />
            {t('schemes.askCopilot')}
          </button>
        </div>
      </div>
    </div>
  )
}
