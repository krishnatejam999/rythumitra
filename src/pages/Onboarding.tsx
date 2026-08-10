import { useState } from 'react'
import { ArrowRight, Check, Globe, Plus, Sprout } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n, LANGUAGES } from '../i18n'
import { FarmForm } from '../components/FarmForm'
import { LogoMark, Wordmark } from '../components/Logo'
import { Button } from '../components/ui'
import { cn } from '../lib/cn'

export function Onboarding() {
  const { t, lang, setLang } = useI18n()
  const { user, farms, navigate, setFarmId, toast } = useApp()
  const [creating, setCreating] = useState(false)
  const [langOpen, setLangOpen] = useState(false)

  return (
    <div className="relative min-h-screen overflow-hidden bg-navy-950 px-4 py-10">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-brand-600/25 blur-[110px]" />
        <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-ai-500/15 blur-[120px]" />
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />
      </div>

      <div className="relative mx-auto w-full max-w-xl animate-fadeUp">
        {/* top bar */}
        <div className="flex items-center justify-between">
          <button onClick={() => navigate('landing')} className="flex items-center gap-2.5 text-white">
            <LogoMark className="h-10 w-10" />
            <Wordmark dark />
          </button>
          <div className="relative">
            <button
              onClick={() => setLangOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-bold text-white/90 backdrop-blur transition hover:bg-white/10"
            >
              <Globe className="h-4 w-4 text-ai-300" />
              {LANGUAGES.find((l) => l.code === lang)?.native}
            </button>
            {langOpen && (
              <div className="absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-2xl border border-forest-100 bg-white p-2 shadow-2xl animate-fadeUp">
                {LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => {
                      setLang(l.code)
                      setLangOpen(false)
                    }}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition',
                      l.code === lang ? 'bg-brand-50 font-bold text-brand-800' : 'text-navy-900 hover:bg-forest-50',
                    )}
                  >
                    <span>{l.flag}</span>
                    <span className="flex-1 font-semibold">{l.native}</span>
                    {l.code === lang && <Check className="h-4 w-4 text-brand-600" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-10 text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-ai-300">{t('onboard.eyebrow')}</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {t('onboard.welcome', { name: user?.name ?? '' })}
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm font-medium text-brand-100/85">{t('onboard.empty.sub')}</p>
        </div>

        {/* existing farms (unlikely here, but safe) */}
        {farms.length > 0 && (
          <div className="mt-8 rounded-3xl border border-white/15 bg-white p-5">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-forest-400">{t('farm.myFarms')}</p>
            <div className="mt-3 space-y-2">
              {farms.map((f) => (
                <button
                  key={f.id}
                  onClick={() => {
                    setFarmId(f.id)
                    toast(t('farm.switch'), 'info')
                    navigate('dashboard')
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl border border-forest-100 p-3 text-left transition hover:border-brand-300 hover:bg-brand-50/40"
                >
                  <span className="text-2xl">{f.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-extrabold text-navy-950">{f.name}</span>
                    <span className="block text-[11px] font-semibold text-forest-500">
                      {f.crop} · {f.areaAcres} {t('farms.unit')} · {f.district}, {f.state}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-brand-600" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* create CTA */}
        <div className="mt-8 rounded-3xl border border-white/15 bg-white p-7 shadow-2xl">
          {!creating ? (
            <div className="text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-lg shadow-brand-600/30">
                <Sprout className="h-7 w-7" />
              </span>
              <h2 className="mt-4 font-display text-xl font-extrabold text-navy-950">{t('onboard.empty.title')}</h2>
              <Button size="xl" className="mt-5 w-full" onClick={() => setCreating(true)}>
                <Plus className="h-5 w-5" /> {t('farm.add')}
              </Button>
            </div>
          ) : (
            <FarmForm embedded onClose={() => setCreating(false)} />
          )}
        </div>
      </div>
    </div>
  )
}
