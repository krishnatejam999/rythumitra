import { Suspense, lazy } from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useApp } from './store/AppStore'
import type { RouteName } from './store/AppStore'
import { Header } from './components/Header'
import { Sidebar } from './components/Sidebar'
import { MobileNav } from './components/MobileNav'
import { AUTHED_ROUTES } from './lib/routes'
import { cn } from './lib/cn'
import { Skeleton } from './components/ui'
import { LogoMark } from './components/Logo'

// Lazy-loaded pages — the app shell stays small and each page loads on demand.
const Landing = lazy(() => import('./pages/Landing').then((m) => ({ default: m.Landing })))
const Login = lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })))
const Onboarding = lazy(() => import('./pages/Onboarding').then((m) => ({ default: m.Onboarding })))
const Dashboard = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })))
const DigitalTwin = lazy(() => import('./pages/DigitalTwin').then((m) => ({ default: m.DigitalTwin })))
const Scanner = lazy(() => import('./pages/Scanner').then((m) => ({ default: m.Scanner })))
const Result = lazy(() => import('./pages/Result').then((m) => ({ default: m.Result })))
const Copilot = lazy(() => import('./pages/Copilot').then((m) => ({ default: m.Copilot })))
const AlertsPage = lazy(() => import('./pages/Alerts').then((m) => ({ default: m.AlertsPage })))
const HistoryPage = lazy(() => import('./pages/History').then((m) => ({ default: m.HistoryPage })))
const WeatherPage = lazy(() => import('./pages/Weather').then((m) => ({ default: m.WeatherPage })))
const IrrigationPage = lazy(() => import('./pages/Irrigation').then((m) => ({ default: m.IrrigationPage })))
const ForecastPage = lazy(() => import('./pages/Forecast').then((m) => ({ default: m.ForecastPage })))
const NutrientsPage = lazy(() => import('./pages/Nutrients').then((m) => ({ default: m.NutrientsPage })))
const YieldPage = lazy(() => import('./pages/Yield').then((m) => ({ default: m.YieldPage })))
const CareLibrary = lazy(() => import('./pages/CareLibrary').then((m) => ({ default: m.CareLibrary })))
const SchemesPage = lazy(() => import('./pages/Schemes').then((m) => ({ default: m.SchemesPage })))
const MarketPage = lazy(() => import('./pages/Market').then((m) => ({ default: m.MarketPage })))
const CalendarPage = lazy(() => import('./pages/CropCalendar').then((m) => ({ default: m.CropCalendar })))
const ExpensesPage = lazy(() => import('./pages/Expenses').then((m) => ({ default: m.Expenses })))
const SalesPage = lazy(() => import('./pages/SalesLog').then((m) => ({ default: m.SalesLog })))
const ChecklistPage = lazy(() => import('./pages/Checklist').then((m) => ({ default: m.Checklist })))
const CalculatorPage = lazy(() => import('./pages/Calculator').then((m) => ({ default: m.Calculator })))
const ArchitecturePage = lazy(() => import('./pages/Architecture').then((m) => ({ default: m.ArchitecturePage })))
const TechnologyPage = lazy(() => import('./pages/Technology').then((m) => ({ default: m.TechnologyPage })))

function PageFallback() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-28 w-full" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-44 w-full" />
      </div>
    </div>
  )
}

/** Branded splash shown while the session + farms are being loaded. */
function Splash() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-navy-950">
      <span className="relative">
        <LogoMark className="h-16 w-16 animate-pulse" />
        <span className="absolute -inset-4 -z-10 rounded-3xl bg-brand-500/20 blur-2xl" />
      </span>
      <p className="text-sm font-bold uppercase tracking-[0.25em] text-ai-300">RythuMitra</p>
    </div>
  )
}

function RoutePage({ route }: { route: RouteName }) {
  return (
    <Suspense fallback={<PageFallback />}>
      <InnerRoutePage route={route} />
    </Suspense>
  )
}

function InnerRoutePage({ route }: { route: RouteName }) {
  switch (route) {
    case 'dashboard':
      return <Dashboard />
    case 'twin':
      return <DigitalTwin />
    case 'scan':
      return <Scanner />
    case 'result':
      return <Result />
    case 'copilot':
      return <Copilot />
    case 'alerts':
      return <AlertsPage />
    case 'history':
      return <HistoryPage />
    case 'weather':
      return <WeatherPage />
    case 'irrigation':
      return <IrrigationPage />
    case 'forecast':
      return <ForecastPage />
    case 'nutrients':
      return <NutrientsPage />
    case 'yield':
      return <YieldPage />
    case 'care':
      return <CareLibrary />
    case 'schemes':
      return <SchemesPage />
    case 'market':
      return <MarketPage />
    case 'calendar':
      return <CalendarPage />
    case 'expenses':
      return <ExpensesPage />
    case 'sales':
      return <SalesPage />
    case 'checklist':
      return <ChecklistPage />
    case 'calculator':
      return <CalculatorPage />
    case 'architecture':
      return <ArchitecturePage />
    case 'technology':
      return <TechnologyPage />
    default:
      return <Dashboard />
  }
}

function ToastStack() {
  const { toasts, dismissToast } = useApp()
  if (!toasts.length) return null
  return (
    <div className="pointer-events-none fixed right-3 top-20 z-[90] flex w-[min(92vw,360px)] flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            'pointer-events-auto flex items-start gap-2.5 rounded-2xl border p-3.5 text-sm font-semibold shadow-2xl backdrop-blur animate-fadeUp',
            toast.tone === 'success'
              ? 'border-brand-200 bg-white/95 text-brand-800'
              : toast.tone === 'warn'
                ? 'border-sun-200 bg-white/95 text-sun-700'
                : 'border-forest-100 bg-white/95 text-navy-900',
          )}
        >
          {toast.tone === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
          ) : toast.tone === 'warn' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-sun-500" />
          ) : (
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-ai-500" />
          )}
          <span className="flex-1 leading-snug">{toast.text}</span>
          <button onClick={() => dismissToast(toast.id)} className="text-forest-400 transition hover:text-navy-900" aria-label="Dismiss">
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  )
}

export default function App() {
  const { route, user, booting, needsFarm } = useApp()

  if (route === 'landing') {
    return (
      <>
        <Suspense fallback={<PageFallback />}>
          <Landing />
        </Suspense>
        <ToastStack />
      </>
    )
  }

  // public pages
  if (route === 'login' || route === 'onboarding') {
    const page = route === 'login' ? <Login /> : <Onboarding />
    return (
      <>
        <Suspense fallback={<PageFallback />}>{page}</Suspense>
        <ToastStack />
      </>
    )
  }

  // app pages require a signed-in farmer
  if (AUTHED_ROUTES.includes(route) && !user) {
    if (booting) return <Splash />
    return (
      <>
        <Suspense fallback={<PageFallback />}>
          <Login />
        </Suspense>
        <ToastStack />
      </>
    )
  }

  // signed-in but no farm yet → onboarding
  if (AUTHED_ROUTES.includes(route) && needsFarm) {
    return (
      <>
        <Suspense fallback={<PageFallback />}>
          <Onboarding />
        </Suspense>
        <ToastStack />
      </>
    )
  }

  return (
    <div className="min-h-screen bg-cream pb-24 md:pb-12">
      <Sidebar />
      <div className="md:pl-72">
        <Header />
        <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
          <RoutePage route={route} />
        </main>
      </div>
      <MobileNav />
      <ToastStack />
    </div>
  )
}
