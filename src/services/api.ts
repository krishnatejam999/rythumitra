// ============================================================
// RYTHUMITRA — Real API Client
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
// Image-aware scan inference and the multilingual Copilot run in
// the client engines (engine/inference.ts, engine/copilot.ts) —
// the documented seam where a real ML backend plugs in later.
// ============================================================

import { runScan } from '../engine/inference'
import type { ExpenseItem, Farm, IncomeItem, Language, ReminderItem, RiskLevel, SaleItem, TaskItem } from '../types'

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

export class ApiError extends Error {
  status: string
  constructor(status: string, message: string) {
    super(message)
    this.status = status
    this.name = 'ApiError'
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
  /** True when the real API server is reachable. */
  async serverOnline(): Promise<boolean> {
    try {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 1500)
      const res = await fetch(`${API_BASE}/health`, { signal: ctrl.signal })
      clearTimeout(timer)
      const data = (await res.json()) as { ok?: boolean; mode?: string }
      return data?.ok === true && (data.mode === 'reference-server' || data.mode === 'rythumitra-api')
    } catch {
      return false
    }
  },

  // ---------- auth ----------
  auth: {
    signup: (body: { name: string; phone: string; password: string; lang: Language }) =>
      post<{ token: string; user: AuthUser }>('/auth/signup', body),
    signin: (body: { phone: string; password: string }) => post<{ token: string; user: AuthUser }>('/auth/signin', body),
    signout: () => post('/auth/signout', {}),
    me: () => req<{ user: AuthUser }>('/auth/me'),
    updateMe: (body: { name?: string; lang?: Language }) =>
      req<{ user: AuthUser }>('/auth/me', { method: 'PATCH', body: JSON.stringify(body) }),
  },

  // ---------- farms ----------
  farms: {
    list: () => req<Farm[]>('/farms'),
    create: (body: { name: string; crop: string; areaAcres: number; district: string; state: string }) =>
      post<Farm>('/farms', body),
    get: (id: string) => req<Farm>(`/farms/${id}`),
    update: (id: string, body: Partial<{ name: string; crop: string; areaAcres: number; district: string; state: string }>) =>
      req<Farm>(`/farms/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    remove: (id: string) => req<{ ok: boolean }>(`/farms/${id}`, { method: 'DELETE' }),
  },

  // ---------- farmer tools ----------
  reminders: {
    list: (farmId: string) => req<ReminderItem[]>(`/farms/${farmId}/reminders`),
    add: (farmId: string, body: { title: string; dueAt: number; type: string }) => post<ReminderItem>(`/farms/${farmId}/reminders`, body),
    toggle: (farmId: string, id: string, done: boolean) =>
      req<{ ok: boolean }>(`/farms/${farmId}/reminders/${id}`, { method: 'PATCH', body: JSON.stringify({ done }) }),
    remove: (farmId: string, id: string) => req<{ ok: boolean }>(`/farms/${farmId}/reminders/${id}`, { method: 'DELETE' }),
  },
  expenses: {
    list: (farmId: string) => req<ExpenseItem[]>(`/farms/${farmId}/expenses`),
    add: (farmId: string, body: { title: string; amount: number; category: string; dateAt: number }) =>
      post<ExpenseItem>(`/farms/${farmId}/expenses`, body),
    remove: (farmId: string, id: string) => req<{ ok: boolean }>(`/farms/${farmId}/expenses?id=${id}`, { method: 'DELETE' }),
  },
  income: {
    list: (farmId: string) => req<IncomeItem[]>(`/farms/${farmId}/income`),
    add: (farmId: string, body: { title: string; amount: number; category: string; dateAt: number }) =>
      post<IncomeItem>(`/farms/${farmId}/income`, body),
    remove: (farmId: string, id: string) => req<{ ok: boolean }>(`/farms/${farmId}/income?id=${id}`, { method: 'DELETE' }),
  },
  sales: {
    list: (farmId: string) => req<SaleItem[]>(`/farms/${farmId}/sales`),
    add: (farmId: string, body: { crop: string; quantity: number; unit: string; pricePerUnit: number; buyer: string; dateAt: number }) =>
      post<SaleItem>(`/farms/${farmId}/sales`, body),
    remove: (farmId: string, id: string) => req<{ ok: boolean }>(`/farms/${farmId}/sales?id=${id}`, { method: 'DELETE' }),
  },
  tasks: {
    list: (farmId: string) => req<TaskItem[]>(`/farms/${farmId}/tasks`),
    add: (farmId: string, body: { title: string; zone: string; dateAt: number }) => post<TaskItem>(`/farms/${farmId}/tasks`, body),
    toggle: (farmId: string, id: string, done: boolean) =>
      req<{ ok: boolean }>(`/farms/${farmId}/tasks/${id}`, { method: 'PATCH', body: JSON.stringify({ done }) }),
    remove: (farmId: string, id: string) => req<{ ok: boolean }>(`/farms/${farmId}/tasks/${id}`, { method: 'DELETE' }),
  },
  scans: {
    add: (farmId: string, meta: ScanMeta) => post<Farm>(`/farms/${farmId}/scans`, meta),
  },

  // ---------- derived intelligence (server mirrors; client engines localize) ----------
  weather: (farmId: string) => req<{ weather: Farm['weather']; simulated: boolean }>(`/weather/${farmId}`),
  irrigation: (farmId: string) =>
    req<{ days: Farm['irrigation']; soilMoisturePct: number; simulated: boolean }>(`/irrigation/${farmId}`),
  alerts: (farmId: string) => req<Farm['alerts']>(`/alerts/${farmId}`),
  riskForecast: (farmId: string, level: RiskLevel) => req(`/ai/disease-risk?farm=${farmId}&level=${level}`),

  // ---------- client-side inference (image-aware; ML plug-in seam) ----------
  scanImage(payload: { imageDataUrl: string; farm: Farm }) {
    return (async () => {
      const { prediction } = await runScan({ imageDataUrl: payload.imageDataUrl, farm: payload.farm })
      return { prediction }
    })()
  },
}

export const formatMoney = (n: number): string => `₹${Math.round(n).toLocaleString('en-IN')}`
