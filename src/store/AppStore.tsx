import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { ChatMessage, CropScan, DiseasePrediction, Farm, Language, Toast, UserProfile } from '../types'
import { LanguageProvider, useI18n } from '../i18n'
import { copilotReply } from '../engine/copilot'
import { AUTHED_ROUTES } from '../lib/routes'
import { api, getToken, setToken } from '../services/api'

export type RouteName =
  | 'landing'
  | 'login'
  | 'onboarding'
  | 'dashboard'
  | 'twin'
  | 'scan'
  | 'result'
  | 'copilot'
  | 'alerts'
  | 'history'
  | 'weather'
  | 'irrigation'
  | 'forecast'
  | 'nutrients'
  | 'yield'
  | 'care'
  | 'schemes'
  | 'market'
  | 'calendar'
  | 'expenses'
  | 'sales'
  | 'checklist'
  | 'calculator'
  | 'architecture'
  | 'technology'

interface AppStoreValue {
  route: RouteName
  navigate: (route: RouteName) => void
  lang: Language
  setLang: (l: Language) => void
  t: (key: string, vars?: Record<string, string | number>) => string
  farm: Farm
  farmId: string
  setFarmId: (id: string) => void
  farms: Farm[]
  booting: boolean
  needsFarm: boolean
  serverOnline: boolean
  user: UserProfile | null
  signin: (phone: string, password: string) => Promise<RouteName | null>
  signup: (name: string, phone: string, password: string) => Promise<RouteName | null>
  logout: () => void
  createFarm: (input: { name: string; crop: string; areaAcres: number; district: string; state: string }) => Promise<Farm>
  updateFarm: (id: string, patch: Partial<{ name: string; crop: string; areaAcres: number; district: string; state: string }>) => Promise<Farm>
  deleteFarm: (id: string) => Promise<void>
  scans: CropScan[]
  latestScan: CropScan | null
  startScan: (imageDataUrl: string, farmId: string) => CropScan
  completeScan: (scanId: string, result: DiseasePrediction) => void
  failScan: (scanId: string, error: string) => void
  sampleScanRequested: boolean
  requestSampleScan: () => void
  clearSampleScan: () => void
  copilot: ChatMessage[]
  askCopilot: (question: string) => Promise<string>
  healthModal: boolean
  setHealthModal: (v: boolean) => void
  toasts: Toast[]
  toast: (text: string, tone?: Toast['tone']) => void
  dismissToast: (id: string) => void
  scrollSignal: { id: number; target: string } | null
  requestScroll: (target: string) => void
  apiModeLabel: 'api-server' | 'demo-engine'
}

const AppContext = createContext<AppStoreValue | null>(null)

const ROUTE_MAP: Record<string, RouteName> = {
  '': 'landing',
  landing: 'landing',
  login: 'login',
  onboarding: 'onboarding',
  app: 'dashboard',
  dashboard: 'dashboard',
  twin: 'twin',
  scan: 'scan',
  result: 'result',
  copilot: 'copilot',
  alerts: 'alerts',
  history: 'history',
  weather: 'weather',
  irrigation: 'irrigation',
  forecast: 'forecast',
  nutrients: 'nutrients',
  yield: 'yield',
  care: 'care',
  schemes: 'schemes',
  market: 'market',
  calendar: 'calendar',
  expenses: 'expenses',
  sales: 'sales',
  checklist: 'checklist',
  calculator: 'calculator',
  architecture: 'architecture',
  technology: 'technology',
}

function parseHash(): RouteName {
  const raw = window.location.hash.replace(/^#\/?/, '')
  const seg = raw.split('/').filter(Boolean)
  const key = seg[0] ?? ''
  if (seg[0] === 'app') return ROUTE_MAP[seg[1] ?? ''] ?? 'dashboard'
  return ROUTE_MAP[key] ?? 'landing'
}

// Never rendered — only satisfies the non-null `farm` type while the app
// gates authed pages behind session + farm bootstrap.
const PLACEHOLDER_FARM: Farm = {
  id: '',
  name: '',
  district: '',
  state: '',
  crop: '',
  areaAcres: 1,
  growthStage: 'Vegetative',
  daysToHarvest: 60,
  healthScore: 0,
  healthBreakdown: { crop: 0, water: 0, disease: 0, weather: 0, nutrient: 0 },
  zones: [],
  weather: [],
  irrigation: [],
  soilMoisturePct: 0,
  nutrients: { nitrogen: 'Normal', phosphorus: 'Normal', potassium: 'Normal' },
  yield: { unit: 'tons', current: 0, bestCase: 0, riskAdjusted: 0, factors: [] },
  alerts: [],
  events: [],
  pastScans: [],
  baseRisk: 'Low',
  baseDiseaseRiskPct: 0,
  emoji: '🌱',
  accent: '#16a34a',
}

function StoreInner({ children }: { children: ReactNode }) {
  const { lang, setLang, t } = useI18n()
  const [route, setRoute] = useState<RouteName>(() => parseHash())
  const [farmId, setFarmIdState] = useState<string>('')
  const [farms, setFarms] = useState<Farm[]>([])
  const [booting, setBooting] = useState(true)
  const [serverOnline, setServerOnline] = useState(true)
  const [scans, setScans] = useState<CropScan[]>([])
  const [copilot, setCopilot] = useState<ChatMessage[]>([])
  const [healthModal, setHealthModal] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [user, setUser] = useState<UserProfile | null>(null)
  const [sampleScanRequested, setSampleScanRequested] = useState(false)
  const [scrollSignal, setScrollSignal] = useState<{ id: number; target: string } | null>(null)
  const [pendingRoute, setPendingRoute] = useState<RouteName | null>(null)
  const [apiModeLabel, setApiModeLabel] = useState<'api-server' | 'demo-engine'>('demo-engine')
  const copilotRef = useRef(copilot)
  copilotRef.current = copilot
  const userRef = useRef(user)
  userRef.current = user
  const farmRef = useRef<Farm>(PLACEHOLDER_FARM)
  const pendingRef = useRef<RouteName | null>(null)
  pendingRef.current = pendingRoute
  const prevLang = useRef(lang)

  // ---------- bootstrap: session + farms ----------
  const loadFarms = useCallback(async () => {
    const list = await api.farms.list()
    setFarms(list)
    setFarmIdState((prev) => {
      if (list.some((f) => f.id === prev)) return prev
      try {
        const stored = localStorage.getItem('rythumitra.farm')
        if (stored && list.some((f) => f.id === stored)) return stored
      } catch {
        /* ignore */
      }
      return list[0]?.id ?? ''
    })
    return list
  }, [])

  useEffect(() => {
    let mounted = true
    const boot = async () => {
      const online = await api.serverOnline()
      if (!mounted) return
      setServerOnline(online)
      setApiModeLabel(online ? 'api-server' : 'demo-engine')
      const token = getToken()
      if (token) {
        try {
          const { user: u } = await api.auth.me()
          if (!mounted) return
          setUser({ name: u.name, phone: u.phone, lang: u.lang, id: u.id })
          setLang(u.lang)
          await loadFarms()
        } catch {
          setToken(null)
        }
      }
      if (mounted) setBooting(false)
    }
    void boot()
    return () => {
      mounted = false
    }
  }, [loadFarms, setLang])

  useEffect(() => {
    const onHash = () => setRoute(parseHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [route, farmId])

  // remember where a logged-out farmer was heading so sign-in can resume it
  useEffect(() => {
    if (AUTHED_ROUTES.includes(route) && !user) setPendingRoute(route)
  }, [route, user])

  // persist language preference to the account
  useEffect(() => {
    if (prevLang.current !== lang && userRef.current && !booting) {
      void api.auth.updateMe({ lang }).catch(() => {})
    }
    prevLang.current = lang
  }, [lang, booting])

  const navigate = useCallback((r: RouteName) => {
    const hash =
      r === 'landing' ? '#/landing' : r === 'login' ? '#/login' : r === 'onboarding' ? '#/onboarding' : r === 'dashboard' ? '#/app' : `#/app/${r}`
    if (parseHash() === r) {
      setRoute(r)
      return
    }
    window.location.hash = hash
  }, [])

  const setFarmId = useCallback((id: string) => {
    setFarmIdState(id)
    try {
      localStorage.setItem('rythumitra.farm', id)
    } catch {
      /* ignore */
    }
  }, [])

  // ---------- auth ----------
  const afterAuth = useCallback(
    async (dest: RouteName | null): Promise<RouteName | null> => {
      const d = dest ?? pendingRef.current
      pendingRef.current = null
      setPendingRoute(null)
      return d
    },
    [],
  )

  const signin = useCallback(
    async (phone: string, password: string): Promise<RouteName | null> => {
      const { token, user: u } = await api.auth.signin({ phone, password })
      setToken(token)
      setUser({ name: u.name, phone: u.phone, lang: u.lang, id: u.id })
      setLang(u.lang)
      await loadFarms()
      return afterAuth(null)
    },
    [afterAuth, loadFarms, setLang],
  )

  const signup = useCallback(
    async (name: string, phone: string, password: string): Promise<RouteName | null> => {
      const { token, user: u } = await api.auth.signup({ name, phone, password, lang })
      setToken(token)
      setUser({ name: u.name, phone: u.phone, lang: u.lang, id: u.id })
      setLang(u.lang)
      await loadFarms()
      return afterAuth(null)
    },
    [afterAuth, loadFarms, lang, setLang],
  )

  const logout = useCallback(() => {
    void api.auth.signout().catch(() => {})
    setToken(null)
    setUser(null)
    setFarms([])
    setFarmIdState('')
    setScans([])
    setCopilot([])
    setPendingRoute(null)
    pendingRef.current = null
    try {
      localStorage.removeItem('rythumitra.farm')
    } catch {
      /* ignore */
    }
  }, [])

  // ---------- farms ----------
  const createFarm = useCallback(
    async (input: { name: string; crop: string; areaAcres: number; district: string; state: string }): Promise<Farm> => {
      const f = await api.farms.create(input)
      setFarms((prev) => [f, ...prev])
      setFarmIdState(f.id)
      try {
        localStorage.setItem('rythumitra.farm', f.id)
      } catch {
        /* ignore */
      }
      return f
    },
    [],
  )

  const updateFarm = useCallback(
    async (id: string, patch: Partial<{ name: string; crop: string; areaAcres: number; district: string; state: string }>) => {
      const f = await api.farms.update(id, patch)
      setFarms((prev) => prev.map((x) => (x.id === id ? f : x)))
      return f
    },
    [],
  )

  const deleteFarm = useCallback(async (id: string) => {
    await api.farms.remove(id)
    setFarms((prev) => {
      const rest = prev.filter((x) => x.id !== id)
      const next = rest[0]?.id ?? ''
      setFarmIdState(next)
      try {
        if (next) localStorage.setItem('rythumitra.farm', next)
        else localStorage.removeItem('rythumitra.farm')
      } catch {
        /* ignore */
      }
      return rest
    })
  }, [])

  const farm = useMemo(() => farms.find((f) => f.id === farmId) ?? farms[0] ?? PLACEHOLDER_FARM, [farms, farmId])
  farmRef.current = farm

  const needsFarm = !booting && user !== null && farms.length === 0
  const latestScan = useMemo(() => scans.find((s) => s.status === 'complete') ?? null, [scans])

  // ---------- scans ----------
  const startScan = useCallback((imageDataUrl: string, fId: string) => {
    const scan: CropScan = {
      id: `scan-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      farmId: fId,
      timestamp: Date.now(),
      imageDataUrl,
      thumbnail: imageDataUrl,
      status: 'analyzing',
    }
    setScans((prev) => [scan, ...prev])
    return scan
  }, [])

  const completeScan = useCallback((scanId: string, result: DiseasePrediction) => {
    setScans((prev) => prev.map((s) => (s.id === scanId ? { ...s, status: 'complete', result } : s)))
    // persist scan metadata to the farm's history (images stay on device)
    const f = farmRef.current
    if (f && f.id) {
      void api.scans
        .add(f.id, {
          crop: result.crop,
          condition: result.condition,
          confidence: result.confidence,
          severity: result.severity,
          risk: result.risk,
        })
        .then((updated) => setFarms((prev) => prev.map((x) => (x.id === updated.id ? updated : x))))
        .catch(() => {})
    }
  }, [])

  const failScan = useCallback((scanId: string, error: string) => {
    setScans((prev) => prev.map((s) => (s.id === scanId ? { ...s, status: 'error', error } : s)))
  }, [])

  const requestSampleScan = useCallback(() => setSampleScanRequested(true), [])
  const clearSampleScan = useCallback(() => setSampleScanRequested(false), [])

  const toast = useCallback((text: string, tone: Toast['tone'] = 'info') => {
    const id = `toast-${Date.now()}-${Math.floor(Math.random() * 1000)}`
    setToasts((prev) => [...prev, { id, text, tone }])
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 4200)
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((x) => x.id !== id))
  }, [])

  const askCopilot = useCallback(
    async (question: string): Promise<string> => {
      const userMsg: ChatMessage = {
        id: `m-${Date.now()}-u`,
        role: 'user',
        text: question,
        time: Date.now(),
      }
      setCopilot((prev) => [...prev, userMsg])
      const scan = scans.find((s) => s.status === 'complete') ?? null
      await new Promise((r) => setTimeout(r, 700 + Math.random() * 500))
      const reply = copilotReply(question, farm, lang, t, scan?.result ?? null)
      const mitraMsg: ChatMessage = {
        id: `m-${Date.now()}-m`,
        role: 'mitra',
        text: reply.text,
        intent: reply.intent,
        time: Date.now(),
      }
      setCopilot((prev) => [...prev, mitraMsg])
      return reply.text
    },
    [farm, lang, scans, t],
  )

  const requestScroll = useCallback((target: string) => {
    setScrollSignal({ id: Date.now(), target })
  }, [])

  const value: AppStoreValue = {
    route,
    navigate,
    lang,
    setLang,
    t,
    farm,
    farmId,
    setFarmId,
    farms,
    booting,
    needsFarm,
    serverOnline,
    user,
    signin,
    signup,
    logout,
    createFarm,
    updateFarm,
    deleteFarm,
    scans,
    latestScan,
    startScan,
    completeScan,
    failScan,
    sampleScanRequested,
    requestSampleScan,
    clearSampleScan,
    copilot,
    askCopilot,
    healthModal,
    setHealthModal,
    toasts,
    toast,
    dismissToast,
    scrollSignal,
    requestScroll,
    apiModeLabel,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  return (
    <LanguageProvider>
      <StoreInner>{children}</StoreInner>
    </LanguageProvider>
  )
}

export function useApp(): AppStoreValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppStoreProvider')
  return ctx
}
