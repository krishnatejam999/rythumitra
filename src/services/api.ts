// ============================================================
// RYTHUMITRA — Real API Client (with Local Mode fallback)
// ------------------------------------------------------------
// Talks to the Node + SQLite server (server/index.mjs) which
// owns auth, per-user farms and all farmer-tool records.
//
//   POST /api/auth/signup | /signin | /signout | GET|PATCH /api/auth/me
//   GET|POST /api/farms   GET|PATCH|DELETE /api/farms/:id
//   .../reminders | /expenses | /income | /sales | /tasks | /scans
//   GET /api/weather/:id | /irrigation/:id | /alerts/:id
//   GET /api/ai/disease-risk?farm=:id
//
// When the server is unreachable (static hosting like GitHub
// Pages, no internet, or an expo USB build), every call falls
// back to Local Mode (services/local.ts) which persists the
// same data in the visitor's browser. The UI shows an honest
// "Browser demo mode" badge in that case.
//
// Image-aware scan inference and the multilingual Copilot run in
// the client engines (engine/inference.ts, engine/copilot.ts) —
// the documented seam where a real ML backend plugs in later.
// ============================================================

import { runScan } from '../engine/inference'
import type { ExpenseItem, Farm, IncomeItem, Language, ReminderItem, RiskLevel, SaleItem, TaskItem } from '../types'
import { localApi, setLocalMode, isLocalMode } from './local'
import { ApiError } from './errors'

export { ApiError }

const TOKEN_KEY = 'rythumitra.token'

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}
export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* ignore */
  }
}

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) || '/api'

async function req<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, { ...init, headers: { ...headers, ...(init.headers as Record<string, string> | undefined) } })
  } catch {
    throw new ApiError('network', 'Network error — could not reach the RythuMitra server.')
  }
  if (res.status === 401) {
    setToken(null)
    throw new ApiError('unauthorized', 'Your session has expired. Please sign in again.')
  }
  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const data = (await res.json()) as { error?: string }
      if (data?.error) message = data.error
    } catch {
      /* keep default message */
    }
    throw new ApiError(String(res.status), message)
  }
  return (await res.json()) as T
}

const post = <T,>(path: string, body: unknown): Promise<T> => req<T>(path, { method: 'POST', body: JSON.stringify(body) })

export interface AuthUser {
  id: string
  name: string
  phone: string
  lang: Language
}

export interface ScanMeta {
  crop: string
  condition: string
  confidence: number
  severity: string
  risk: string
  note?: string
}

export const api = {
  /** True when the real API server is reachable; otherwise Local Mode. */
  async serverOnline(): Promise<boolean> {
    try {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 1500)
      const res = await fetch(`${API_BASE}/health`, { signal: ctrl.signal })
      clearTimeout(timer)
      const data = (await res.json()) as { ok?: boolean; mode?: string }
      const online = data?.ok === true && (data.mode === 'reference-server' || data.mode === 'rythumitra-api')
      setLocalMode(!online)
      return online
    } catch {
      setLocalMode(true)
      return false
    }
  },

  // ---------- auth ----------
  auth: {
    signup: (body: { name: string; phone: string; password: string; lang: Language }) =>
      isLocalMode() ? localApi.auth.signup(body) : post<{ token: string; user: AuthUser }>('/auth/signup', body),
    signin: (body: { phone: string; password: string }) =>
      isLocalMode() ? localApi.auth.signin(body) : post<{ token: string; user: AuthUser }>('/auth/signin', body),
    signout: () => (isLocalMode() ? localApi.auth.signout() : post('/auth/signout', {})),
    me: () => (isLocalMode() ? localApi.auth.me() : req<{ user: AuthUser }>('/auth/me')),
    updateMe: (body: { name?: string; lang?: Language }) =>
      isLocalMode()
        ? localApi.auth.updateMe(body)
        : req<{ user: AuthUser }>('/auth/me', { method: 'PATCH', body: JSON.stringify(body) }),
  },

  // ---------- farms ----------
  farms: {
    list: () => (isLocalMode() ? localApi.farms.list() : req<Farm[]>('/farms')),
    create: (body: { name: string; crop: string; areaAcres: number; district: string; state: string }) =>
      isLocalMode() ? localApi.farms.create(body) : post<Farm>('/farms', body),
    get: (id: string) => (isLocalMode() ? localApi.farms.get(id) : req<Farm>(`/farms/${id}`)),
    update: (id: string, body: Partial<{ name: string; crop: string; areaAcres: number; district: string; state: string }>) =>
      isLocalMode()
        ? localApi.farms.update(id, body)
        : req<Farm>(`/farms/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    remove: (id: string) =>
      isLocalMode() ? localApi.farms.remove(id) : req<{ ok: boolean }>(`/farms/${id}`, { method: 'DELETE' }),
  },

  // ---------- farmer tools ----------
  reminders: {
    list: (farmId: string) => (isLocalMode() ? localApi.reminders.list(farmId) : req<ReminderItem[]>(`/farms/${farmId}/reminders`)),
    add: (farmId: string, body: { title: string; dueAt: number; type: string }) =>
      isLocalMode() ? localApi.reminders.add(farmId, body) : post<ReminderItem>(`/farms/${farmId}/reminders`, body),
    toggle: (farmId: string, id: string, done: boolean) =>
      isLocalMode()
        ? localApi.reminders.toggle(farmId, id, done)
        : req<{ ok: boolean }>(`/farms/${farmId}/reminders/${id}`, { method: 'PATCH', body: JSON.stringify({ done }) }),
    remove: (farmId: string, id: string) =>
      isLocalMode() ? localApi.reminders.remove(farmId, id) : req<{ ok: boolean }>(`/farms/${farmId}/reminders/${id}`, { method: 'DELETE' }),
  },
  expenses: {
    list: (farmId: string) => (isLocalMode() ? localApi.expenses.list(farmId) : req<ExpenseItem[]>(`/farms/${farmId}/expenses`)),
    add: (farmId: string, body: { title: string; amount: number; category: string; dateAt: number }) =>
      isLocalMode() ? localApi.expenses.add(farmId, body) : post<ExpenseItem>(`/farms/${farmId}/expenses`, body),
    remove: (farmId: string, id: string) =>
      isLocalMode() ? localApi.expenses.remove(farmId, id) : req<{ ok: boolean }>(`/farms/${farmId}/expenses?id=${id}`, { method: 'DELETE' }),
  },
  income: {
    list: (farmId: string) => (isLocalMode() ? localApi.income.list(farmId) : req<IncomeItem[]>(`/farms/${farmId}/income`)),
    add: (farmId: string, body: { title: string; amount: number; category: string; dateAt: number }) =>
      isLocalMode() ? localApi.income.add(farmId, body) : post<IncomeItem>(`/farms/${farmId}/income`, body),
    remove: (farmId: string, id: string) =>
      isLocalMode() ? localApi.income.remove(farmId, id) : req<{ ok: boolean }>(`/farms/${farmId}/income?id=${id}`, { method: 'DELETE' }),
  },
  sales: {
    list: (farmId: string) => (isLocalMode() ? localApi.sales.list(farmId) : req<SaleItem[]>(`/farms/${farmId}/sales`)),
    add: (farmId: string, body: { crop: string; quantity: number; unit: string; pricePerUnit: number; buyer: string; dateAt: number }) =>
      isLocalMode() ? localApi.sales.add(farmId, body) : post<SaleItem>(`/farms/${farmId}/sales`, body),
    remove: (farmId: string, id: string) =>
      isLocalMode() ? localApi.sales.remove(farmId, id) : req<{ ok: boolean }>(`/farms/${farmId}/sales?id=${id}`, { method: 'DELETE' }),
  },
  tasks: {
    list: (farmId: string) => (isLocalMode() ? localApi.tasks.list(farmId) : req<TaskItem[]>(`/farms/${farmId}/tasks`)),
    add: (farmId: string, body: { title: string; zone: string; dateAt: number }) =>
      isLocalMode() ? localApi.tasks.add(farmId, body) : post<TaskItem>(`/farms/${farmId}/tasks`, body),
    toggle: (farmId: string, id: string, done: boolean) =>
      isLocalMode()
        ? localApi.tasks.toggle(farmId, id, done)
        : req<{ ok: boolean }>(`/farms/${farmId}/tasks/${id}`, { method: 'PATCH', body: JSON.stringify({ done }) }),
    remove: (farmId: string, id: string) =>
      isLocalMode() ? localApi.tasks.remove(farmId, id) : req<{ ok: boolean }>(`/farms/${farmId}/tasks/${id}`, { method: 'DELETE' }),
  },
  scans: {
    add: (farmId: string, meta: ScanMeta) =>
      isLocalMode() ? localApi.scans.add(farmId, meta) : post<Farm>(`/farms/${farmId}/scans`, meta),
  },

  // ---------- derived intelligence (server mirrors; client engines localize) ----------
  weather: (farmId: string) =>
    isLocalMode()
      ? localApi.weather(farmId)
      : req<{ weather: Farm['weather']; simulated: boolean }>(`/weather/${farmId}`),
  irrigation: (farmId: string) =>
    isLocalMode()
      ? localApi.irrigation(farmId)
      : req<{ days: Farm['irrigation']; soilMoisturePct: number; simulated: boolean }>(`/irrigation/${farmId}`),
  alerts: (farmId: string) => (isLocalMode() ? localApi.alerts(farmId) : req<Farm['alerts']>(`/alerts/${farmId}`)),
  riskForecast: (farmId: string, level: RiskLevel) =>
    isLocalMode() ? localApi.riskForecast(farmId) : req(`/ai/disease-risk?farm=${farmId}&level=${level}`),

  // ---------- client-side inference (image-aware; ML plug-in seam) ----------
  scanImage(payload: { imageDataUrl: string; farm: Farm }) {
    return (async () => {
      const { prediction } = await runScan({ imageDataUrl: payload.imageDataUrl, farm: payload.farm })
      return { prediction }
    })()
  },
}

export const formatMoney = (n: number): string => `₹${Math.round(n).toLocaleString('en-IN')}`
