import { useState } from 'react'
import {
  Bell,
  BookOpen,
  Calculator,
  CalendarDays,
  Check,
  ChevronDown,
  ClipboardCheck,
  Globe,
  HandCoins,
  History,
  Home,
  Landmark,
  LineChart,
  LogOut,
  MessageCircle,
  Plus,
  ScanLine,
  Sparkles,
  Sprout,
  Store,
  ThermometerSun,
  Droplets,
  ShieldAlert,
  Wallet,
  Wheat,
  FlaskConical,
  Wrench,
  Cpu,
  User,
} from 'lucide-react'
import { LANGUAGES, useI18n } from '../i18n'
import { useApp } from '../store/AppStore'
import { LogoMark, Wordmark } from './Logo'
import { FarmForm } from './FarmForm'
import { cn } from '../lib/cn'
import type { RouteName } from '../store/AppStore'

const NAV: { route: RouteName; key: string; icon: typeof Home }[] = [
  { route: 'dashboard', key: 'nav.dashboard', icon: Home },
  { route: 'twin', key: 'nav.farm', icon: Sprout },
  { route: 'scan', key: 'nav.scan', icon: ScanLine },
  { route: 'copilot', key: 'nav.ai', icon: MessageCircle },
  { route: 'alerts', key: 'nav.alerts', icon: Bell },
  { route: 'history', key: 'nav.history', icon: History },
]

const INSIGHTS: { route: RouteName; key: string; icon: typeof LineChart }[] = [
  { route: 'weather', key: 'weather.title', icon: ThermometerSun },
  { route: 'irrigation', key: 'irr.title', icon: Droplets },
  { route: 'forecast', key: 'fc.title', icon: ShieldAlert },
  { route: 'nutrients', key: 'nut.title', icon: FlaskConical },
  { route: 'yield', key: 'yield.title', icon: Wheat },
]

const TOOLS: { route: RouteName; key: string; icon: typeof CalendarDays }[] = [
  { route: 'calendar', key: 'nav.calendar', icon: CalendarDays },
  { route: 'expenses', key: 'nav.expenses', icon: Wallet },
  { route: 'sales', key: 'nav.sales', icon: HandCoins },
  { route: 'checklist', key: 'nav.checklist', icon: ClipboardCheck },
  { route: 'calculator', key: 'nav.calculator', icon: Calculator },
]

const LEARN: { route: RouteName; key: string; icon: typeof Wrench }[] = [
  { route: 'architecture', key: 'nav.architecture', icon: Wrench },
  { route: 'technology', key: 'nav.technology', icon: Cpu },
]

const RESOURCES: { route: RouteName; key: string; icon: typeof BookOpen }[] = [
  { route: 'care', key: 'nav.care', icon: BookOpen },
  { route: 'schemes', key: 'nav.schemes', icon: Landmark },
  { route: 'market', key: 'nav.market', icon: Store },
]

export function Sidebar() {
  const { route, navigate, user, logout, toast } = useApp()
  const { t, lang, setLang } = useI18n()
  const [insightsOpen, setInsightsOpen] = useState(true)
  const [langOpen, setLangOpen] = useState(false)
  const [formOpen, setFormOpen] = useState(false)

  const isInsight = INSIGHTS.some((i) => i.route === route)

  const itemCls = (active: boolean) =>
    cn(
      'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all',
      active ? 'bg-brand-600 text-white shadow-md shadow-brand-600/25' : 'text-forest-600 hover:bg-brand-50 hover:text-navy-900',
    )

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r border-forest-100 bg-white md:flex">
      {/* brand */}
      <button onClick={() => navigate('landing')} className="flex items-center gap-2.5 px-6 pb-5 pt-6 text-left" aria-label="RythuMitra home">
        <LogoMark className="h-10 w-10" />
        <span>
          <Wordmark />
          <span className="block text-[9px] font-semibold uppercase tracking-[0.18em] text-brand-600">AI Farm Intelligence</span>
        </span>
      </button>

      {/* nav */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-4 pb-4">
        <p className="px-3 pb-1.5 pt-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-forest-400">{t('common.today')}</p>
        {NAV.map((item) => (
          <button
            key={item.route}
            onClick={() => navigate(item.route)}
            className={cn(itemCls(route === item.route || (item.route === 'dashboard' && route === 'result')))}
          >
            <item.icon className="h-[18px] w-[18px] shrink-0" />
            {t(item.key)}
          </button>
        ))}

        {/* insights group */}
        <div className="pt-3">
          <button
            onClick={() => setInsightsOpen((v) => !v)}
            className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold', isInsight ? 'text-brand-700' : 'text-forest-600 hover:bg-brand-50 hover:text-navy-900')}
          >
            <Sparkles className="h-[18px] w-[18px] shrink-0" />
            {t('nav.insights')}
            <ChevronDown className={cn('ml-auto h-4 w-4 text-forest-400 transition-transform', insightsOpen && 'rotate-180')} />
          </button>
          {insightsOpen && (
            <div className="ml-3 mt-1 space-y-0.5 border-l border-forest-100 pl-3">
              {INSIGHTS.map((item) => (
                <button key={item.route} onClick={() => navigate(item.route)} className={cn(itemCls(route === item.route), '!py-2 text-[13px]')}>
                  <item.icon className="h-4 w-4 shrink-0" />
                  {t(item.key)}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* farm tools group */}
        <div className="pt-3">
          <p className="px-3 pb-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-forest-400">{t('nav.manage')}</p>
          {TOOLS.map((item) => (
            <button key={item.route} onClick={() => navigate(item.route)} className={cn(itemCls(route === item.route))}>
              <item.icon className="h-[18px] w-[18px] shrink-0" />
              {t(item.key)}
            </button>
          ))}
        </div>

        {/* resources group */}
        <div className="pt-3">
          <p className="px-3 pb-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-forest-400">{t('nav.resources')}</p>
          {RESOURCES.map((item) => (
            <button key={item.route} onClick={() => navigate(item.route)} className={cn(itemCls(route === item.route))}>
              <item.icon className="h-[18px] w-[18px] shrink-0" />
              {t(item.key)}
            </button>
          ))}
        </div>

        {/* learn group */}
        <div className="pt-3">
          <p className="px-3 pb-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-forest-400">{t('landing.fusion.future')}</p>
          {LEARN.map((item) => (
            <button key={item.route} onClick={() => navigate(item.route)} className={cn(itemCls(route === item.route))}>
              <item.icon className="h-[18px] w-[18px] shrink-0" />
              {t(item.key)}
            </button>
          ))}
        </div>
      </nav>

      {/* bottom: expo + language + user */}
      <div className="border-t border-forest-100 p-4">
        <div className="mb-2 grid grid-cols-2 gap-2">
          <button
            onClick={() => setFormOpen(true)}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 px-2 py-2 text-xs font-extrabold text-white shadow-lg shadow-brand-600/25 transition hover:brightness-110 active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5" />
            {t('farm.add')}
          </button>
          <div className="relative">
            <button
              onClick={() => setLangOpen((v) => !v)}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-forest-200 bg-white px-2 py-2 text-xs font-extrabold text-navy-900 transition hover:border-brand-300"
            >
              <Globe className="h-3.5 w-3.5 text-ai-500" />
              <span className="truncate">{LANGUAGES.find((l) => l.code === lang)?.native}</span>
              <ChevronDown className="h-3 w-3 text-forest-400" />
            </button>
            {langOpen && (
              <div className="absolute bottom-11 left-0 z-50 max-h-72 w-56 overflow-y-auto rounded-2xl border border-forest-100 bg-white p-2 shadow-2xl animate-fadeUp" role="listbox">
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
        </div>

        {user ? (
          <div className="mt-3 flex items-center gap-3 rounded-2xl border border-forest-100 bg-cream p-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 font-display text-sm font-extrabold text-white">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-extrabold text-navy-950">{user.name}</span>
              <span className="block truncate text-[10px] font-semibold text-forest-400">{user.phone}</span>
            </span>
            <button
              onClick={() => {
                logout()
                toast(t('user.logout'), 'info')
                navigate('login')
              }}
              className="rounded-lg p-2 text-forest-400 transition hover:bg-ember-50 hover:text-ember-600"
              aria-label={t('user.logout')}
              title={t('user.logout')}
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => navigate('login')}
            className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-forest-100 bg-cream p-3 text-left transition hover:border-brand-200"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-100 text-forest-600">
              <User className="h-5 w-5" />
            </span>
            <span className="text-sm font-bold text-navy-950">{t('nav.enterApp')}</span>
          </button>
        )}
      </div>

      {formOpen && <FarmForm onClose={() => setFormOpen(false)} onSaved={() => setFormOpen(false)} />}
    </aside>
  )
}
