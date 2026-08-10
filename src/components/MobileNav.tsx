import { Bell, Home, MessageCircle, ScanLine, Sprout } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n } from '../i18n'
import { cn } from '../lib/cn'

export function MobileNav() {
  const { route, navigate } = useApp()
  const { t } = useI18n()

  const items = [
    {
      route: 'dashboard' as const,
      key: 'nav.home',
      icon: Home,
      match: ['dashboard', 'result', 'weather', 'irrigation', 'forecast', 'nutrients', 'yield', 'history', 'calendar', 'expenses', 'sales', 'checklist', 'calculator'],
    },
    { route: 'twin' as const, key: 'nav.farm', icon: Sprout, match: ['twin'] },
    { route: 'copilot' as const, key: 'nav.ai', icon: MessageCircle, match: ['copilot'] },
    { route: 'alerts' as const, key: 'nav.alerts', icon: Bell, match: ['alerts'] },
  ]

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-forest-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden" aria-label="Primary">
      <div className="mx-auto grid max-w-md grid-cols-5 items-center px-2 py-1.5">
        {items.slice(0, 2).map((it) => (
          <NavBtn key={it.route} active={it.match.includes(route)} onClick={() => navigate(it.route)} label={t(it.key)}>
            <it.icon className="h-5 w-5" />
          </NavBtn>
        ))}

        {/* center scan button */}
        <div className="relative flex justify-center">
          <button
            onClick={() => navigate('scan')}
            className={cn(
              'absolute -top-6 flex h-14 w-14 items-center justify-center rounded-2xl border-4 border-white shadow-xl transition-all active:scale-95',
              route === 'scan'
                ? 'bg-gradient-to-br from-ai-400 to-ai-600 text-white'
                : 'bg-gradient-to-br from-brand-500 to-brand-700 text-white',
            )}
            aria-label={t('nav.scan')}
          >
            <ScanLine className="h-6 w-6" />
          </button>
          <span className="mt-8 text-[10px] font-bold text-navy-900">{t('nav.scan')}</span>
        </div>

        {items.slice(2).map((it) => (
          <NavBtn key={it.route} active={it.match.includes(route)} onClick={() => navigate(it.route)} label={t(it.key)}>
            <it.icon className="h-5 w-5" />
          </NavBtn>
        ))}
      </div>
      <div className="flex items-center justify-center gap-1 border-t border-forest-50 py-1 text-[10px] font-semibold text-forest-400">
        {t('common.powered')}
      </div>
    </nav>
  )
}

function NavBtn({
  active,
  onClick,
  label,
  children,
}: {
  active: boolean
  onClick: () => void
  label: string
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={cn('flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition-colors', active ? 'text-brand-600' : 'text-forest-400')}
    >
      {children}
      <span className="mt-0.5">{label}</span>
    </button>
  )
}
