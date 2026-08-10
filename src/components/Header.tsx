import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Globe, HardDrive, LogOut, MapPin, Pencil, Plus } from 'lucide-react'
import { LANGUAGES, useI18n } from '../i18n'
import { useApp } from '../store/AppStore'
import { LogoMark, Wordmark } from './Logo'
import { FarmForm } from './FarmForm'
import { cn } from '../lib/cn'

export function Header() {
  const { t, lang, setLang } = useI18n()
  const { route, navigate, farmId, setFarmId, farms, user, logout, toast, apiModeLabel } = useApp()
  const [langOpen, setLangOpen] = useState(false)
  const [farmOpen, setFarmOpen] = useState(false)
  const [userOpen, setUserOpen] = useState(false)
  const [formMode, setFormMode] = useState<'new' | 'edit' | null>(null)
  const langRef = useRef<HTMLDivElement>(null)
  const farmRef = useRef<HTMLDivElement>(null)
  const userRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false)
      if (farmRef.current && !farmRef.current.contains(e.target as Node)) setFarmOpen(false)
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserOpen(false)
    }
    window.addEventListener('mousedown', close)
    return () => window.removeEventListener('mousedown', close)
  }, [])

  const isAppPage = route !== 'landing' && route !== 'login' && route !== 'onboarding' && route !== 'architecture' && route !== 'technology'
  const activeFarm = farms.find((f) => f.id === farmId) ?? farms[0]
  const tools = [
    { route: 'calendar' as const, key: 'nav.calendar' },
    { route: 'expenses' as const, key: 'nav.expenses' },
    { route: 'sales' as const, key: 'nav.sales' },
    { route: 'checklist' as const, key: 'nav.checklist' },
    { route: 'calculator' as const, key: 'nav.calculator' },
  ]

  return (
    <header className="sticky top-0 z-50 border-b border-forest-100/80 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button onClick={() => navigate('landing')} className="flex items-center gap-2.5 md:hidden" aria-label="RythuMitra home">
          <LogoMark className="h-9 w-9" />
        </button>
        <span className="hidden md:block">
          <Wordmark />
        </span>

        <div className="ml-auto flex items-center gap-2">
          {/* Honest mode badge — shown when data lives in the browser (no server) */}
          {apiModeLabel === 'demo-engine' && (
            <button
              onClick={() => navigate('technology')}
              title={t('mode.local')}
              className="hidden items-center gap-1.5 rounded-xl border border-sun-300/70 bg-sun-50 px-3 py-2 text-[11px] font-extrabold text-sun-700 transition hover:bg-sun-100 sm:flex"
            >
              <HardDrive className="h-3.5 w-3.5" />
              <span className="whitespace-nowrap">{t('mode.local')}</span>
            </button>
          )}

          {/* Language selector — always available */}
          <div ref={langRef} className="relative">
            <button
              onClick={() => setLangOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-xl bg-navy-900 px-3 py-2 text-sm font-bold text-white shadow-md shadow-navy-900/20 transition hover:bg-navy-800"
              aria-haspopup="listbox"
              aria-expanded={langOpen}
            >
              <Globe className="h-4 w-4 text-ai-300" />
              <span className="hidden sm:inline">{LANGUAGES.find((l) => l.code === lang)?.native}</span>
              <ChevronDown className="h-3.5 w-3.5 text-white/60" />
            </button>
            {langOpen && (
              <div className="absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-2xl border border-forest-100 bg-white p-2 shadow-2xl animate-fadeUp" role="listbox">
                {LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    role="option"
                    aria-selected={l.code === lang}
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
                    <span className="flex-1">
                      <span className="block font-semibold">{l.native}</span>
                      <span className="block text-[10px] text-forest-500">{l.english}</span>
                    </span>
                    {l.code === lang && <Check className="h-4 w-4 text-brand-600" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {isAppPage && (
            <>
              {/* Farm switcher */}
              <div ref={farmRef} className="relative hidden md:block">
                <button
                  onClick={() => setFarmOpen((v) => !v)}
                  className="flex items-center gap-1.5 rounded-xl border border-forest-200 bg-white px-3 py-2 text-sm font-semibold text-navy-900 transition hover:border-brand-300"
                >
                  <MapPin className="h-4 w-4 text-brand-600" />
                  <span className="max-w-[130px] truncate">{activeFarm ? `${activeFarm.emoji} ${activeFarm.name}` : t('farm.add')}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-forest-400" />
                </button>
                {farmOpen && (
                  <div className="absolute right-0 top-12 z-50 w-72 overflow-hidden rounded-2xl border border-forest-100 bg-white p-2 shadow-2xl animate-fadeUp">
                    <div className="flex items-center justify-between px-2 py-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-forest-400">{t('farm.myFarms')}</p>
                      <button
                        onClick={() => {
                          setFarmOpen(false)
                          setFormMode('new')
                        }}
                        className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-extrabold text-brand-600 transition hover:bg-brand-50"
                      >
                        <Plus className="h-3 w-3" /> {t('farm.add')}
                      </button>
                    </div>
                    {farms.map((f) => (
                      <div key={f.id} className="group relative">
                        <button
                          onClick={() => {
                            setFarmId(f.id)
                            setFarmOpen(false)
                          }}
                          className={cn(
                            'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 pr-8 text-left transition',
                            farmId === f.id ? 'bg-brand-50' : 'hover:bg-forest-50',
                          )}
                        >
                          <span className="text-xl">{f.emoji}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-bold text-navy-950">{f.name}</span>
                            <span className="block text-[11px] text-forest-500">
                              {f.crop} · {f.district}, {f.state} · {f.areaAcres} {t('farms.unit')}
                            </span>
                          </span>
                          <span className="text-right">
                            <span className="block font-display text-sm font-extrabold text-brand-600">{f.healthScore}</span>
                            <span className="block text-[9px] uppercase text-forest-400">{t('farms.health')}</span>
                          </span>
                          {farmId === f.id && <Check className="absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-600" />}
                        </button>
                        {farmId === f.id && (
                          <button
                            onClick={() => {
                              setFarmOpen(false)
                              setFormMode('edit')
                            }}
                            className="absolute right-1 top-1 z-10 hidden rounded-md bg-brand-600 p-1 text-white group-hover:block"
                            aria-label={t('farm.edit')}
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* User chip */}
              <div ref={userRef} className="relative">
                <button
                  onClick={() => setUserOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-xl border border-forest-200 bg-white px-2 py-1.5 transition hover:border-brand-300"
                  aria-label={t('user.profile')}
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-600 font-display text-xs font-extrabold text-white">
                    {user ? user.name.slice(0, 1).toUpperCase() : '?'}
                  </span>
                  <span className="hidden max-w-[90px] truncate text-sm font-bold text-navy-950 md:block">{user?.name ?? t('nav.enterApp')}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-forest-400" />
                </button>
                {userOpen && (
                  <div className="absolute right-0 top-12 z-50 w-60 overflow-hidden rounded-2xl border border-forest-100 bg-white p-2 shadow-2xl animate-fadeUp">
                    <p className="px-2 py-1.5 text-[11px] font-bold uppercase tracking-wider text-forest-400">{t('user.profile')}</p>
                    <div className="mb-1 rounded-xl bg-cream px-3 py-2.5">
                      <p className="truncate text-sm font-extrabold text-navy-950">{user?.name ?? '—'}</p>
                      <p className="truncate text-xs font-semibold text-forest-500">+91 {user?.phone ?? '—'}</p>
                    </div>
                    <button
                      onClick={() => {
                        setUserOpen(false)
                        setFormMode('new')
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-navy-900 transition hover:bg-brand-50"
                    >
                      <Plus className="h-4 w-4 text-brand-600" /> {t('farm.add')}
                    </button>
                    <button
                      onClick={() => {
                        logout()
                        setUserOpen(false)
                        toast(t('user.logout'), 'info')
                        navigate('login')
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-ember-600 transition hover:bg-ember-50"
                    >
                      <LogOut className="h-4 w-4" /> {t('user.logout')}
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* mobile secondary row: farm select + quick tools */}
      {isAppPage && (
        <div className="flex items-center gap-2 overflow-x-auto border-t border-forest-50 px-4 py-1.5 md:hidden">
          <select
            value={farmId || ''}
            onChange={(e) => setFarmId(e.target.value)}
            className="shrink-0 rounded-lg border border-forest-200 bg-white px-2 py-1 text-xs font-bold text-navy-900"
            aria-label={t('farm.switch')}
          >
            {farms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.emoji} {f.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => navigate('weather')}
            className={cn('shrink-0 rounded-full px-3 py-1 text-[11px] font-bold', route === 'weather' ? 'bg-brand-600 text-white' : 'bg-forest-100 text-forest-700')}
          >
            {t('weather.title')}
          </button>
          <button
            onClick={() => navigate('irrigation')}
            className={cn('shrink-0 rounded-full px-3 py-1 text-[11px] font-bold', route === 'irrigation' ? 'bg-brand-600 text-white' : 'bg-forest-100 text-forest-700')}
          >
            {t('irr.title')}
          </button>
          <button
            onClick={() => navigate('forecast')}
            className={cn('shrink-0 rounded-full px-3 py-1 text-[11px] font-bold', route === 'forecast' ? 'bg-brand-600 text-white' : 'bg-forest-100 text-forest-700')}
          >
            {t('fc.title')}
          </button>
          <button
            onClick={() => navigate('nutrients')}
            className={cn('shrink-0 rounded-full px-3 py-1 text-[11px] font-bold', route === 'nutrients' ? 'bg-brand-600 text-white' : 'bg-forest-100 text-forest-700')}
          >
            {t('nut.title')}
          </button>
          <button
            onClick={() => navigate('yield')}
            className={cn('shrink-0 rounded-full px-3 py-1 text-[11px] font-bold', route === 'yield' ? 'bg-brand-600 text-white' : 'bg-forest-100 text-forest-700')}
          >
            {t('yield.title')}
          </button>
          {tools.map((tool) => (
            <button
              key={tool.route}
              onClick={() => navigate(tool.route)}
              className={cn('shrink-0 rounded-full px-3 py-1 text-[11px] font-bold', route === tool.route ? 'bg-brand-600 text-white' : 'bg-forest-100 text-forest-700')}
            >
              {t(tool.key)}
            </button>
          ))}
          <button
            onClick={() => navigate('care')}
            className={cn('shrink-0 rounded-full px-3 py-1 text-[11px] font-bold', route === 'care' ? 'bg-brand-600 text-white' : 'bg-forest-100 text-forest-700')}
          >
            {t('nav.care')}
          </button>
          <button
            onClick={() => navigate('schemes')}
            className={cn('shrink-0 rounded-full px-3 py-1 text-[11px] font-bold', route === 'schemes' ? 'bg-brand-600 text-white' : 'bg-forest-100 text-forest-700')}
          >
            {t('nav.schemes')}
          </button>
          <button
            onClick={() => navigate('market')}
            className={cn('shrink-0 rounded-full px-3 py-1 text-[11px] font-bold', route === 'market' ? 'bg-brand-600 text-white' : 'bg-forest-100 text-forest-700')}
          >
            {t('nav.market')}
          </button>
        </div>
      )}

      {formMode && (
        <FarmForm
          farm={formMode === 'edit' ? activeFarm : undefined}
          onClose={() => setFormMode(null)}
          onSaved={() => setFormMode(null)}
        />
      )}
    </header>
  )
}
