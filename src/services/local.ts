// ============================================================
// RYTHUMITRA — Local Mode (offline / static-hosting fallback)
// ------------------------------------------------------------
// Used automatically when the API server is unreachable (e.g.
// GitHub Pages, a USB stick at an expo, or no internet).
//
//  • Accounts, farms and farmer-tool records live in THIS
//    browser's localStorage — every visitor gets their own
//    private data on their own device.
//  • Honest labelling: the UI shows a "Browser demo mode" badge
//    so nobody mistakes browser storage for a real server.
//  • The API surface mirrors services/api.ts exactly, so the
//    app code is identical in both modes. A real server can be
//    plugged back in without touching the UI.
// ============================================================

import type {
  ExpenseItem,
  Farm,
  FarmZone,
  IncomeItem,
  Language,
  NutrientLevel,
  ReminderItem,
  RiskLevel,
  SaleItem,
  TaskItem,
  WeatherCondition,
} from '../types'
import { getCrop } from '../data/crops'
import type { CropProfile } from '../data/crops'
import { ApiError } from './errors'

// ---------------- mode flag (set by api.serverOnline) ----------------
let localMode = false
export function setLocalMode(v: boolean) {
  localMode = v
}
export function isLocalMode() {
  return localMode
}

// ---------------- localStorage helpers ----------------
const LS = {
  read<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : fallback
    } catch {
      return fallback
    }
  },
  write(key: string, value: unknown) {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* storage full / private mode — ignore */
    }
  },
}

const USERS_KEY = 'rythumitra.local.users'
const SESSION_KEY = 'rythumitra.local.session'
const FARMS_KEY = 'rythumitra.local.farms'
const TOOLS_KEY = 'rythumitra.local.tools'

interface LocalUser {
  id: string
  name: string
  phone: string
  pass: string
  lang: Language
}
interface LocalSession {
  userId: string
}
interface FarmTools {
  reminders: ReminderItem[]
  expenses: ExpenseItem[]
  income: IncomeItem[]
  sales: SaleItem[]
  tasks: TaskItem[]
}

const uid = () => `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
const now = () => Date.now()

const getUsers = (): LocalUser[] => LS.read<LocalUser[]>(USERS_KEY, [])
const getSession = (): LocalSession | null => LS.read<LocalSession | null>(SESSION_KEY, null)
const getFarmsFor = (userId: string): Farm[] => {
  const all = LS.read<Record<string, Farm[]>>(FARMS_KEY, {})
  return all[userId] ?? []
}
const saveFarmsFor = (userId: string, farms: Farm[]) => {
  const all = LS.read<Record<string, Farm[]>>(FARMS_KEY, {})
  all[userId] = farms
  LS.write(FARMS_KEY, all)
}
const getTools = (farmId: string): FarmTools =>
  LS.read<Record<string, FarmTools>>(TOOLS_KEY, {})[farmId] ?? {
    reminders: [],
    expenses: [],
    income: [],
    sales: [],
    tasks: [],
  }
const saveTools = (farmId: string, tools: FarmTools) => {
  const all = LS.read<Record<string, FarmTools>>(TOOLS_KEY, {})
  all[farmId] = tools
  LS.write(TOOLS_KEY, all)
}

function requireSession(): LocalUser {
  const session = getSession()
  const user = session ? getUsers().find((u) => u.id === session.userId) : undefined
  if (!user) throw new ApiError('unauthorized', 'Your session has expired. Please sign in again.')
  return user
}
function getFarmRow(farmId: string, userId: string): Farm | null {
  return getFarmsFor(userId).find((f) => f.id === farmId) ?? null
}

// ---------------- deterministic farm generator (port of server) ----------------
function hashStr(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
function mulberry32(a: number) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const randid = () => `r-${Math.random().toString(36).slice(2, 10)}`

export function generateLocalFarm(input: { name: string; crop: string; areaAcres: number; district: string; state: string }): Farm {
  const profile: CropProfile | undefined = getCrop(input.crop)
  if (!profile) throw new ApiError('400', 'unknown crop')
  const rnd = mulberry32(hashStr(input.name + input.crop + input.areaAcres + input.district + now()))

  const tempBase = profile.tempRange[0]
  const humBase = profile.humidityRange[0]
  const temps = Array.from({ length: 7 }, (_, i) => Math.round(tempBase + Math.sin(i / 1.6) * 4 + (rnd() - 0.5) * 3))
  const hums = Array.from({ length: 7 }, (_, i) =>
    Math.min(95, Math.max(30, Math.round(humBase + Math.cos(i / 2) * 10 + (rnd() - 0.5) * 8))),
  )
  const rains = Array.from({ length: 7 }, (_, i) => {
    const base = input.crop === 'rice' ? 55 : input.crop === 'cotton' ? 15 : 30
    return Math.max(0, Math.min(95, Math.round(base + Math.sin(i / 1.3) * 35 + (rnd() - 0.5) * 20)))
  })
  const winds = Array.from({ length: 7 }, () => Math.round(8 + rnd() * 10))
  const conds: WeatherCondition[] = rains.map((r) =>
    r >= 70 ? 'Rain' : r >= 45 ? 'Cloudy' : r >= 20 ? 'Partly Cloudy' : 'Clear',
  )

  const weather = temps.map((t, i) => ({
    dayOffset: i,
    tempC: t,
    humidityPct: hums[i],
    rainProbPct: rains[i],
    windKph: winds[i],
    condition: conds[i],
  }))

  let moisture = Math.round(60 + rnd() * 20)
  const irrigation = weather.map((w, i) => {
    const rain = w.rainProbPct
    const rec = rain >= 60 ? 'no' : moisture >= 70 ? 'no' : rain >= 35 ? 'light' : 'irrigate'
    const amountMm = rec === 'no' ? 0 : rec === 'light' ? 8 : 16
    moisture = Math.max(30, Math.min(90, moisture + (rain >= 60 ? 4 : -6) + (rec === 'irrigate' ? 5 : 0)))
    return { dayOffset: i, rainProbPct: rain, soilMoisturePct: moisture, cropRequirement: 'Moderate' as const, recommendation: rec as 'irrigate' | 'light' | 'no', amountMm }
  })

  const stageIdx = Math.min(profile.stages.length - 1, Math.floor(rnd() * profile.stages.length))
  const growthStage = profile.stages[stageIdx] as Farm['growthStage']
  const daysToHarvest = Math.max(7, Math.round(profile.daysToHarvest * (0.4 + rnd() * 0.55)))

  const zones: FarmZone[] = [
    { id: 'A', label: 'Zone A', cropHealth: Math.round(82 + rnd() * 12), diseaseRisk: 'Low', waterStress: 'None', status: 'healthy', issues: [], areaPct: 34 },
    { id: 'B', label: 'Zone B', cropHealth: Math.round(60 + rnd() * 20), diseaseRisk: 'Medium', waterStress: rnd() > 0.5 ? 'Low' : 'Medium', status: 'warning', issues: ['Watch this zone during the next rain spell'], areaPct: 33 },
    { id: 'C', label: 'Zone C', cropHealth: Math.round(75 + rnd() * 15), diseaseRisk: 'Low', waterStress: 'None', status: 'healthy', issues: [], areaPct: 33 },
  ]

  const baseRisk: RiskLevel = rnd() > 0.55 ? 'Medium' : 'Low'
  const diseasePct = baseRisk === 'Medium' ? Math.round(25 + rnd() * 20) : Math.round(8 + rnd() * 12)
  const healthScore = Math.max(55, Math.min(96, Math.round(88 - diseasePct / 3 + rnd() * 6)))
  const cropHealth = zones.reduce((a, z) => a + z.cropHealth, 0) / 3

  const yieldRange = profile.yieldRangeTonsPerAcre
  const current = Number((yieldRange[0] + rnd() * (yieldRange[1] - yieldRange[0])).toFixed(1))
  const best = Number((current * 1.25).toFixed(1))
  const riskAdj = Number((current * 0.85).toFixed(1))

  const alerts = []
  if (rains.slice(0, 2).some((r) => r >= 55)) {
    alerts.push({
      id: randid(), level: 'medium' as const, type: 'irrigation' as const, title: 'RAIN EXPECTED',
      message: `Rain is expected within 48 hours (${Math.max(...rains.slice(0, 2))}% chance).`,
      why: 'The crop will receive water naturally — extra irrigation may cause waterlogging.',
      action: 'Consider delaying irrigation until after the rain.', timeLabel: 'now', read: false,
    })
  }
  if (hums.slice(0, 3).some((h) => h >= 75)) {
    alerts.push({
      id: randid(), level: 'medium' as const, type: 'disease' as const, title: 'HUMIDITY WATCH',
      message: 'High humidity may increase fungal disease risk.',
      why: 'Prolonged leaf wetness favours fungal growth.',
      action: 'Inspect leaves regularly and avoid evening irrigation.', timeLabel: 'now', read: false,
    })
  }
  alerts.push({
    id: randid(), level: 'info' as const, type: 'crop' as const, title: 'FARM CREATED',
    message: `${profile.name} farm registered on RythuMitra.`,
    why: 'Your digital farm twin is ready — scan a leaf to start monitoring.',
    action: 'Open the AI Crop Scanner and scan a leaf.', timeLabel: 'now', read: true,
  })

  const events = [
    { id: randid(), day: 1, title: 'Farm created', description: `${input.name} added with ${input.areaAcres} acres of ${profile.name}.`, type: 'farm' as const },
  ]

  const nutrientPick = (): NutrientLevel => (rnd() > 0.5 ? 'Normal' : 'Low')
  const nutrients = { nitrogen: nutrientPick(), phosphorus: 'Normal' as NutrientLevel, potassium: 'Optimal' as NutrientLevel }

  return {
    id: `farm-${randid()}`,
    name: input.name,
    district: input.district,
    state: input.state,
    crop: profile.name,
    areaAcres: input.areaAcres,
    growthStage,
    daysToHarvest,
    healthScore,
    healthBreakdown: {
      crop: Math.round(cropHealth),
      water: Math.round(moisture),
      disease: Math.round(100 - diseasePct),
      weather: Math.round(75 + rnd() * 20),
      nutrient: nutrients.nitrogen === 'Low' ? Math.round(70 + rnd() * 15) : Math.round(85 + rnd() * 10),
    },
    baseRisk,
    baseDiseaseRiskPct: diseasePct,
    emoji: profile.emoji,
    accent: profile.accent,
    zones,
    weather,
    irrigation,
    soilMoisturePct: irrigation[0].soilMoisturePct,
    nutrients,
    yield: { unit: 'tons', current, bestCase: best, riskAdjusted: riskAdj, factors: [] },
    alerts,
    events,
    pastScans: [],
  }
}

// ---------------- Local API (mirrors services/api.ts) ----------------
export const localApi = {
  auth: {
    async signup(body: { name: string; phone: string; password: string; lang: Language }) {
      const name = String(body.name || '').trim()
      const phone = String(body.phone || '').trim().replace(/\D/g, '').slice(-10)
      if (!name || phone.length < 10 || String(body.password).length < 4) {
        throw new ApiError('400', 'invalid input: name, 10-digit phone and password (min 4 chars) required')
      }
      const users = getUsers()
      if (users.some((u) => u.phone === phone)) throw new ApiError('409', 'phone already registered')
      const user: LocalUser = { id: uid(), name, phone, pass: String(body.password), lang: body.lang || 'en' }
      users.push(user)
      LS.write(USERS_KEY, users)
      LS.write(SESSION_KEY, { userId: user.id })
      return { token: user.id, user: { id: user.id, name, phone, lang: user.lang } }
    },
    async signin(body: { phone: string; password: string }) {
      const phone = String(body.phone || '').trim().replace(/\D/g, '').slice(-10)
      const user = getUsers().find((u) => u.phone === phone)
      if (!user || user.pass !== String(body.password)) throw new ApiError('401', 'invalid phone or password')
      LS.write(SESSION_KEY, { userId: user.id })
      return { token: user.id, user: { id: user.id, name: user.name, phone: user.phone, lang: user.lang } }
    },
    async signout() {
      LS.write(SESSION_KEY, null)
      return { ok: true }
    },
    async me() {
      const u = requireSession()
      return { user: { id: u.id, name: u.name, phone: u.phone, lang: u.lang } }
    },
    async updateMe(body: { name?: string; lang?: Language }) {
      const u = requireSession()
      const users = getUsers()
      const idx = users.findIndex((x) => x.id === u.id)
      if (body.lang && ['en', 'te', 'hi', 'ta', 'kn', 'mr', 'bn'].includes(body.lang)) users[idx].lang = body.lang
      if (body.name && String(body.name).trim()) users[idx].name = String(body.name).trim()
      LS.write(USERS_KEY, users)
      return { user: { id: users[idx].id, name: users[idx].name, phone: users[idx].phone, lang: users[idx].lang } }
    },
  },

  farms: {
    async list() {
      const u = requireSession()
      return getFarmsFor(u.id)
    },
    async create(body: { name: string; crop: string; areaAcres: number; district: string; state: string }) {
      const u = requireSession()
      const farm = generateLocalFarm({
        name: String(body.name || '').trim() || 'My Farm',
        crop: String(body.crop || 'tomato').toLowerCase(),
        areaAcres: Math.max(0.5, Math.min(500, Number(body.areaAcres || 1))),
        district: String(body.district || '').trim(),
        state: String(body.state || '').trim(),
      })
      const farms = getFarmsFor(u.id)
      saveFarmsFor(u.id, [farm, ...farms])
      return farm
    },
    async get(id: string) {
      const u = requireSession()
      const farm = getFarmRow(id, u.id)
      if (!farm) throw new ApiError('404', 'farm not found')
      return farm
    },
    async update(id: string, body: Partial<{ name: string; crop: string; areaAcres: number; district: string; state: string }>) {
      const u = requireSession()
      const farms = getFarmsFor(u.id)
      const idx = farms.findIndex((f) => f.id === id)
      if (idx < 0) throw new ApiError('404', 'farm not found')
      const farm = farms[idx]
      if (body.name) farm.name = String(body.name).trim()
      if (body.district) farm.district = String(body.district).trim()
      if (body.state) farm.state = String(body.state).trim()
      if (body.crop && getCrop(body.crop)) {
        const p = getCrop(body.crop)!
        farm.crop = p.name
        farm.emoji = p.emoji
        farm.accent = p.accent
        farm.growthStage = p.defaultStage as Farm['growthStage']
        farm.daysToHarvest = p.daysToHarvest
      }
      if (body.areaAcres) farm.areaAcres = Math.max(0.5, Math.min(500, Number(body.areaAcres)))
      farms[idx] = farm
      saveFarmsFor(u.id, farms)
      return farm
    },
    async remove(id: string) {
      const u = requireSession()
      saveFarmsFor(u.id, getFarmsFor(u.id).filter((f) => f.id !== id))
      return { ok: true }
    },
  },

  reminders: {
    async list(farmId: string) {
      return getTools(farmId).reminders
    },
    async add(farmId: string, body: { title: string; dueAt: number; type: string }) {
      const item: ReminderItem = {
        id: uid(),
        title: String(body.title || 'Reminder').trim(),
        dueAt: Number(body.dueAt || now()),
        type: (body.type || 'general') as ReminderItem['type'],
        done: false,
      }
      const tools = getTools(farmId)
      tools.reminders = [item, ...tools.reminders]
      saveTools(farmId, tools)
      return item
    },
    async toggle(farmId: string, id: string, done: boolean) {
      const tools = getTools(farmId)
      tools.reminders = tools.reminders.map((r) => (r.id === id ? { ...r, done } : r))
      saveTools(farmId, tools)
      return { ok: true }
    },
    async remove(farmId: string, id: string) {
      const tools = getTools(farmId)
      tools.reminders = tools.reminders.filter((r) => r.id !== id)
      saveTools(farmId, tools)
      return { ok: true }
    },
  },

  expenses: {
    async list(farmId: string) {
      return getTools(farmId).expenses
    },
    async add(farmId: string, body: { title: string; amount: number; category: string; dateAt: number }) {
      const item: ExpenseItem = {
        id: uid(),
        title: String(body.title || 'Expense').trim(),
        amount: Number(body.amount || 0),
        category: String(body.category || 'inputs'),
        dateAt: Number(body.dateAt || now()),
      }
      const tools = getTools(farmId)
      tools.expenses = [item, ...tools.expenses]
      saveTools(farmId, tools)
      return item
    },
    async remove(farmId: string, id: string) {
      const tools = getTools(farmId)
      tools.expenses = tools.expenses.filter((e) => e.id !== id)
      saveTools(farmId, tools)
      return { ok: true }
    },
  },

  income: {
    async list(farmId: string) {
      return getTools(farmId).income
    },
    async add(farmId: string, body: { title: string; amount: number; category: string; dateAt: number }) {
      const item: IncomeItem = {
        id: uid(),
        title: String(body.title || 'Income').trim(),
        amount: Number(body.amount || 0),
        category: String(body.category || 'sales'),
        dateAt: Number(body.dateAt || now()),
      }
      const tools = getTools(farmId)
      tools.income = [item, ...tools.income]
      saveTools(farmId, tools)
      return item
    },
    async remove(farmId: string, id: string) {
      const tools = getTools(farmId)
      tools.income = tools.income.filter((e) => e.id !== id)
      saveTools(farmId, tools)
      return { ok: true }
    },
  },

  sales: {
    async list(farmId: string) {
      return getTools(farmId).sales
    },
    async add(farmId: string, body: { crop: string; quantity: number; unit: string; pricePerUnit: number; buyer: string; dateAt: number }) {
      const qty = Number(body.quantity || 0)
      const price = Number(body.pricePerUnit || 0)
      const item: SaleItem = {
        id: uid(),
        crop: String(body.crop || 'Crop').trim(),
        quantity: qty,
        unit: String(body.unit || 'kg'),
        pricePerUnit: price,
        buyer: String(body.buyer || '').trim(),
        dateAt: Number(body.dateAt || now()),
      }
      const tools = getTools(farmId)
      tools.sales = [item, ...tools.sales]
      tools.income = [
        { id: uid(), title: `Sale: ${item.crop} (${qty} ${item.unit})`, amount: qty * price, category: 'sales', dateAt: item.dateAt },
        ...tools.income,
      ]
      saveTools(farmId, tools)
      return item
    },
    async remove(farmId: string, id: string) {
      const tools = getTools(farmId)
      tools.sales = tools.sales.filter((s) => s.id !== id)
      saveTools(farmId, tools)
      return { ok: true }
    },
  },

  tasks: {
    async list(farmId: string) {
      return getTools(farmId).tasks
    },
    async add(farmId: string, body: { title: string; zone: string; dateAt: number }) {
      const item: TaskItem = {
        id: uid(),
        title: String(body.title || 'Task').trim(),
        zone: String(body.zone || '').trim(),
        done: false,
        dateAt: Number(body.dateAt || now()),
      }
      const tools = getTools(farmId)
      tools.tasks = [item, ...tools.tasks]
      saveTools(farmId, tools)
      return item
    },
    async toggle(farmId: string, id: string, done: boolean) {
      const tools = getTools(farmId)
      tools.tasks = tools.tasks.map((t) => (t.id === id ? { ...t, done } : t))
      saveTools(farmId, tools)
      return { ok: true }
    },
    async remove(farmId: string, id: string) {
      const tools = getTools(farmId)
      tools.tasks = tools.tasks.filter((t) => t.id !== id)
      saveTools(farmId, tools)
      return { ok: true }
    },
  },

  scans: {
    async add(farmId: string, meta: { crop: string; condition: string; confidence: number; severity: string; risk: string; note?: string }) {
      const u = requireSession()
      const farms = getFarmsFor(u.id)
      const idx = farms.findIndex((f) => f.id === farmId)
      if (idx < 0) throw new ApiError('404', 'farm not found')
      const farm = farms[idx]
      const lastDay = farm.events.length ? farm.events[farm.events.length - 1].day : 1
      const scan = {
        id: uid(),
        day: Math.max(1, lastDay + 1),
        crop: String(meta.crop || farm.crop),
        condition: String(meta.condition || 'Healthy'),
        confidence: Number(meta.confidence || 0.9),
        severity: (String(meta.severity || 'Low') as 'Low' | 'Moderate' | 'High'),
        risk: (String(meta.risk || 'Low') as 'Low' | 'Medium' | 'High' | 'Critical'),
        note: String(meta.note || '').trim(),
      }
      farm.pastScans = [scan, ...(farm.pastScans || [])].slice(0, 20)
      farms[idx] = farm
      saveFarmsFor(u.id, farms)
      return farm
    },
  },

  // derived intelligence — read straight from the stored farm
  async weather(farmId: string) {
    const u = requireSession()
    const farm = getFarmRow(farmId, u.id)
    if (!farm) throw new ApiError('404', 'farm not found')
    return { weather: farm.weather, simulated: true }
  },
  async irrigation(farmId: string) {
    const u = requireSession()
    const farm = getFarmRow(farmId, u.id)
    if (!farm) throw new ApiError('404', 'farm not found')
    return { days: farm.irrigation, soilMoisturePct: farm.soilMoisturePct, simulated: true }
  },
  async alerts(farmId: string) {
    const u = requireSession()
    const farm = getFarmRow(farmId, u.id)
    if (!farm) throw new ApiError('404', 'farm not found')
    return farm.alerts
  },
  async riskForecast(farmId: string) {
    const u = requireSession()
    const farm = getFarmRow(farmId, u.id)
    if (!farm) throw new ApiError('404', 'farm not found')
    let risk = farm.baseDiseaseRiskPct
    const days = farm.weather.map((w) => {
      risk = Math.max(5, Math.min(95, Math.round(risk + (w.humidityPct >= 75 ? 8 : -3) + (w.rainProbPct >= 55 ? 5 : -2))))
      return { dayOffset: w.dayOffset, riskPct: risk, humidityPct: w.humidityPct }
    })
    const first = days[0].riskPct
    const last = days[days.length - 1].riskPct
    const trend = last > first + 8 ? 'increasing' : last < first - 8 ? 'falling' : 'stable'
    return { days, trend, explanation: 'AI estimate based on humidity and rainfall outlook.', estimated: true }
  },
}
