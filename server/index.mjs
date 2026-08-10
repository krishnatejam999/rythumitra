// ============================================================
// RYTHUMITRA — Real API Server (Node + SQLite, zero deps)
// ------------------------------------------------------------
//   npm run server          → http://localhost:8787
//   npm run server:prod     → serves API + built dist/ (single deploy)
//
// Storage: SQLite via Node's built-in `node:sqlite` (no npm deps).
// Auth:     phone + password (scrypt hash), bearer-token sessions.
// Farms:    each user owns farms; creating a farm generates realistic
//           weather / zones / irrigation / alerts from the crop profile.
// Honesty:  weather, soil & nutrient values are clearly SIMULATED demo
//           data (no live sensors/APIs) and are labelled in the UI.
// ============================================================

import http from 'node:http'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { readFileSync, existsSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const PORT = Number(process.env.PORT || 8787)
const DB_PATH = process.env.DB_PATH || join(__dirname, 'rythumitra.db')
const CROPS = JSON.parse(readFileSync(join(ROOT, 'data', 'crops.json'), 'utf8'))
const DIST = join(ROOT, 'dist')

// ---------------- SQLite ----------------
mkdirSync(dirname(DB_PATH), { recursive: true })
const db = new DatabaseSync(DB_PATH)
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    lang TEXT NOT NULL DEFAULT 'en',
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS farms (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    crop TEXT NOT NULL,
    area_acres REAL NOT NULL,
    district TEXT NOT NULL DEFAULT '',
    state TEXT NOT NULL DEFAULT '',
    data TEXT NOT NULL,          -- full Farm object (JSON)
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS reminders (
    id TEXT PRIMARY KEY,
    farm_id TEXT NOT NULL,
    title TEXT NOT NULL,
    due_at INTEGER NOT NULL,
    type TEXT NOT NULL DEFAULT 'general',
    done INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    farm_id TEXT NOT NULL,
    title TEXT NOT NULL,
    amount REAL NOT NULL,
    category TEXT NOT NULL DEFAULT 'inputs',
    date_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS income (
    id TEXT PRIMARY KEY,
    farm_id TEXT NOT NULL,
    title TEXT NOT NULL,
    amount REAL NOT NULL,
    category TEXT NOT NULL DEFAULT 'sales',
    date_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sales (
    id TEXT PRIMARY KEY,
    farm_id TEXT NOT NULL,
    crop TEXT NOT NULL,
    quantity REAL NOT NULL,
    unit TEXT NOT NULL DEFAULT 'kg',
    price_per_unit REAL NOT NULL,
    buyer TEXT NOT NULL DEFAULT '',
    date_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    farm_id TEXT NOT NULL,
    title TEXT NOT NULL,
    zone TEXT NOT NULL DEFAULT '',
    done INTEGER NOT NULL DEFAULT 0,
    date_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
`)

// ---------------- helpers ----------------
const id = () => randomBytes(8).toString('hex')
const now = () => Date.now()
const hashPassword = (pw) => {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(pw, salt, 32).toString('hex')
  return `${salt}:${hash}`
}
const verifyPassword = (pw, stored) => {
  try {
    const [salt, hash] = stored.split(':')
    const candidate = scryptSync(pw, salt, 32)
    return timingSafeEqual(candidate, Buffer.from(hash, 'hex'))
  } catch {
    return false
  }
}
const DAY = 24 * 60 * 60 * 1000

function json(res, status, body, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
    ...extraHeaders,
  })
  res.end(JSON.stringify(body))
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = ''
    req.on('data', (c) => (data += c))
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {})
      } catch {
        resolve({})
      }
    })
  })
}

function getToken(req) {
  const h = req.headers.authorization || ''
  if (h.startsWith('Bearer ')) return h.slice(7)
  return null
}

function getSession(token) {
  if (!token) return null
  const row = db.prepare('SELECT * FROM sessions WHERE token = ?').get(token)
  if (!row) return null
  if (row.expires_at < now()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token)
    return null
  }
  return row
}

function requireUser(req, res) {
  const token = getToken(req)
  const session = getSession(token)
  if (!session) {
    json(res, 401, { error: 'unauthorized' })
    return null
  }
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(session.user_id)
  return user || null
}

const getFarmRow = (farmId, userId) =>
  db.prepare('SELECT * FROM farms WHERE id = ? AND user_id = ?').get(farmId, userId)

// ---------------- crop-based farm generator ----------------
// Creates a full Farm object (same shape the frontend already renders)
// from the crop profile + user input. Weather/soil are simulated and
// labelled as such in the UI.
function generateFarm({ name, crop, areaAcres, district, state }) {
  const profile = CROPS[crop]
  if (!profile) return null
  const rnd = mulberry32(hashStr(name + crop + areaAcres + district + now()))

  const tempBase = profile.tempRange[0]
  const humBase = profile.humidityRange[0]
  const temps = Array.from({ length: 7 }, (_, i) => Math.round(tempBase + Math.sin(i / 1.6) * 4 + (rnd() - 0.5) * 3))
  const hums = Array.from({ length: 7 }, (_, i) =>
    Math.min(95, Math.max(30, Math.round(humBase + Math.cos(i / 2) * 10 + (rnd() - 0.5) * 8))),
  )
  const rains = Array.from({ length: 7 }, (_, i) => {
    const base = crop === 'rice' ? 55 : crop === 'cotton' ? 15 : 30
    return Math.max(0, Math.min(95, Math.round(base + Math.sin(i / 1.3) * 35 + (rnd() - 0.5) * 20)))
  })
  const winds = Array.from({ length: 7 }, () => Math.round(8 + rnd() * 10))
  const conds = rains.map((r) => (r >= 70 ? 'Rain' : r >= 45 ? 'Cloudy' : r >= 20 ? 'Partly Cloudy' : 'Clear'))

  const weather = temps.map((t, i) => ({
    dayOffset: i,
    tempC: t,
    humidityPct: hums[i],
    rainProbPct: rains[i],
    windKph: winds[i],
    condition: conds[i],
  }))

  // irrigation recommendation derived from rain + moisture
  let moisture = Math.round(60 + rnd() * 20)
  const irrigation = weather.map((w, i) => {
    const rain = w.rainProbPct
    const rec = rain >= 60 ? 'no' : moisture >= 70 ? 'no' : rain >= 35 ? 'light' : 'irrigate'
    const amountMm = rec === 'no' ? 0 : rec === 'light' ? 8 : 16
    moisture = Math.max(30, Math.min(90, moisture + (rain >= 60 ? 4 : -6) + (rec === 'irrigate' ? 5 : 0)))
    return { dayOffset: i, rainProbPct: rain, soilMoisturePct: moisture, cropRequirement: 'Moderate', recommendation: rec, amountMm }
  })

  const stageIdx = Math.min(profile.stages.length - 1, Math.floor(rnd() * profile.stages.length))
  const growthStage = profile.stages[stageIdx]
  const daysToHarvest = Math.max(7, Math.round(profile.daysToHarvest * (0.4 + rnd() * 0.55)))

  // zones with a healthy/warning split
  const zones = [
    { id: 'A', label: 'Zone A', cropHealth: Math.round(82 + rnd() * 12), diseaseRisk: 'Low', waterStress: 'None', status: 'healthy', issues: [], areaPct: 34 },
    { id: 'B', label: 'Zone B', cropHealth: Math.round(60 + rnd() * 20), diseaseRisk: 'Medium', waterStress: rnd() > 0.5 ? 'Low' : 'Medium', status: 'warning', issues: ['Watch this zone during the next rain spell'], areaPct: 33 },
    { id: 'C', label: 'Zone C', cropHealth: Math.round(75 + rnd() * 15), diseaseRisk: 'Low', waterStress: 'None', status: 'healthy', issues: [], areaPct: 33 },
  ]

  const baseRisk = rnd() > 0.55 ? 'Medium' : 'Low'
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
      id: id(), level: 'medium', type: 'irrigation', title: 'RAIN EXPECTED',
      message: `Rain is expected within 48 hours (${Math.max(...rains.slice(0, 2))}% chance).`,
      why: 'The crop will receive water naturally — extra irrigation may cause waterlogging.',
      action: 'Consider delaying irrigation until after the rain.', timeLabel: 'now', read: false,
    })
  }
  if (hums.slice(0, 3).some((h) => h >= 75)) {
    alerts.push({
      id: id(), level: 'medium', type: 'disease', title: 'HUMIDITY WATCH',
      message: 'High humidity may increase fungal disease risk.',
      why: 'Prolonged leaf wetness favours fungal growth.',
      action: 'Inspect leaves regularly and avoid evening irrigation.', timeLabel: 'now', read: false,
    })
  }
  alerts.push({
    id: id(), level: 'info', type: 'crop', title: 'FARM CREATED',
    message: `${profile.name} farm registered on RythuMitra.`,
    why: 'Your digital farm twin is ready — scan a leaf to start monitoring.',
    action: 'Open the AI Crop Scanner and scan a leaf.', timeLabel: 'now', read: true,
  })

  const events = [
    { id: id(), day: 1, title: 'Farm created', description: `${name} added with ${areaAcres} acres of ${profile.name}.`, type: 'farm' },
  ]

  const nutrients = {
    nitrogen: rnd() > 0.5 ? 'Normal' : 'Low',
    phosphorus: 'Normal',
    potassium: 'Optimal',
  }

  return {
    id: `farm-${id()}`,
    name,
    district,
    state,
    crop: profile.name,
    areaAcres,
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

// deterministic PRNG so a farm is stable across requests
function hashStr(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
function mulberry32(a) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ---------------- HTTP server ----------------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`)
  const path = url.pathname
  const method = req.method

  if (method === 'OPTIONS') return json(res, 204, {})

  // ---------- health ----------
  if (method === 'GET' && path === '/api/health') {
    return json(res, 200, { ok: true, mode: 'reference-server', service: 'rythumitra-api', db: 'sqlite' })
  }

  // ---------- auth ----------
  if (method === 'POST' && path === '/api/auth/signup') {
    const body = await readBody(req)
    const name = String(body.name || '').trim()
    const phone = String(body.phone || '').trim().replace(/\D/g, '').slice(-10)
    const password = String(body.password || '')
    if (!name || phone.length < 10 || password.length < 4) {
      return json(res, 400, { error: 'invalid input: name, 10-digit phone and password (min 4 chars) required' })
    }
    const existing = db.prepare('SELECT id FROM users WHERE phone = ?').get(phone)
    if (existing) return json(res, 409, { error: 'phone already registered' })
    const userId = id()
    db.prepare('INSERT INTO users (id, name, phone, password_hash, lang, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
      userId, name, phone, hashPassword(password), String(body.lang || 'en'), now(),
    )
    const token = randomBytes(24).toString('hex')
    db.prepare('INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(token, userId, now(), now() + 30 * DAY)
    return json(res, 201, { token, user: { id: userId, name, phone, lang: String(body.lang || 'en') } })
  }

  if (method === 'POST' && path === '/api/auth/signin') {
    const body = await readBody(req)
    const phone = String(body.phone || '').trim().replace(/\D/g, '').slice(-10)
    const user = db.prepare('SELECT * FROM users WHERE phone = ?').get(phone)
    if (!user || !verifyPassword(String(body.password || ''), user.password_hash)) {
      return json(res, 401, { error: 'invalid phone or password' })
    }
    const token = randomBytes(24).toString('hex')
    db.prepare('INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(token, user.id, now(), now() + 30 * DAY)
    return json(res, 200, { token, user: { id: user.id, name: user.name, phone: user.phone, lang: user.lang } })
  }

  if (method === 'POST' && path === '/api/auth/signout') {
    const token = getToken(req)
    if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token)
    return json(res, 200, { ok: true })
  }

  if (method === 'GET' && path === '/api/auth/me') {
    const user = requireUser(req, res)
    if (!user) return
    return json(res, 200, { user: { id: user.id, name: user.name, phone: user.phone, lang: user.lang } })
  }

  if (method === 'PATCH' && path === '/api/auth/me') {
    const user = requireUser(req, res)
    if (!user) return
    const body = await readBody(req)
    const lang = body.lang && ['en', 'te', 'hi', 'ta', 'kn', 'mr', 'bn'].includes(body.lang) ? body.lang : user.lang
    const name = String(body.name || user.name).trim() || user.name
    db.prepare('UPDATE users SET name = ?, lang = ? WHERE id = ?').run(name, lang, user.id)
    return json(res, 200, { user: { id: user.id, name, phone: user.phone, lang } })
  }

  // ---------- farms ----------
  if (method === 'GET' && path === '/api/farms') {
    const user = requireUser(req, res)
    if (!user) return
    const rows = db.prepare('SELECT * FROM farms WHERE user_id = ? ORDER BY created_at DESC').all(user.id)
    return json(res, 200, rows.map((r) => JSON.parse(r.data)))
  }

  if (method === 'POST' && path === '/api/farms') {
    const user = requireUser(req, res)
    if (!user) return
    const body = await readBody(req)
    const name = String(body.name || '').trim() || 'My Farm'
    const crop = String(body.crop || 'tomato').toLowerCase()
    const areaAcres = Math.max(0.5, Math.min(500, Number(body.areaAcres || 1)))
    const district = String(body.district || '').trim()
    const state = String(body.state || '').trim()
    const farm = generateFarm({ name, crop, areaAcres, district, state })
    if (!farm) return json(res, 400, { error: 'unknown crop' })
    db.prepare('INSERT INTO farms (id, user_id, name, crop, area_acres, district, state, data, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
      farm.id, user.id, name, crop, areaAcres, district, state, JSON.stringify(farm), now(),
    )
    return json(res, 201, farm)
  }

  const farmMatch = path.match(/^\/api\/farms\/([a-zA-Z0-9-]+)$/)
  if (method === 'GET' && farmMatch) {
    const user = requireUser(req, res)
    if (!user) return
    const row = getFarmRow(farmMatch[1], user.id)
    if (!row) return json(res, 404, { error: 'farm not found' })
    return json(res, 200, JSON.parse(row.data))
  }

  if (method === 'PATCH' && farmMatch) {
    const user = requireUser(req, res)
    if (!user) return
    const row = getFarmRow(farmMatch[1], user.id)
    if (!row) return json(res, 404, { error: 'farm not found' })
    const body = await readBody(req)
    const farm = JSON.parse(row.data)
    if (body.name) farm.name = String(body.name).trim()
    if (body.district) farm.district = String(body.district).trim()
    if (body.state) farm.state = String(body.state).trim()
    if (body.crop && CROPS[body.crop]) {
      const profile = CROPS[body.crop]
      farm.crop = profile.name
      farm.emoji = profile.emoji
      farm.accent = profile.accent
      farm.growthStage = profile.defaultStage
      farm.daysToHarvest = profile.daysToHarvest
    }
    if (body.areaAcres) farm.areaAcres = Math.max(0.5, Math.min(500, Number(body.areaAcres)))
    if (body.zones) farm.zones = body.zones
    db.prepare('UPDATE farms SET name = ?, crop = ?, area_acres = ?, district = ?, state = ?, data = ? WHERE id = ?').run(
      farm.name, String(body.crop || row.crop).toLowerCase(), farm.areaAcres, farm.district, farm.state, JSON.stringify(farm), farm.id,
    )
    return json(res, 200, farm)
  }

  if (method === 'DELETE' && farmMatch) {
    const user = requireUser(req, res)
    if (!user) return
    const row = getFarmRow(farmMatch[1], user.id)
    if (!row) return json(res, 404, { error: 'farm not found' })
    db.prepare('DELETE FROM farms WHERE id = ?').run(farmMatch[1])
    db.prepare('DELETE FROM reminders WHERE farm_id = ?').run(farmMatch[1])
    db.prepare('DELETE FROM expenses WHERE farm_id = ?').run(farmMatch[1])
    db.prepare('DELETE FROM income WHERE farm_id = ?').run(farmMatch[1])
    db.prepare('DELETE FROM sales WHERE farm_id = ?').run(farmMatch[1])
    db.prepare('DELETE FROM tasks WHERE farm_id = ?').run(farmMatch[1])
    return json(res, 200, { ok: true })
  }

  // ---------- farmer tools (per-farm) ----------
  // reminders
  let m = path.match(/^\/api\/farms\/([a-zA-Z0-9-]+)\/reminders$/)
  if (m && method === 'GET') {
    const user = requireUser(req, res)
    if (!user) return
    const rows = db.prepare('SELECT * FROM reminders WHERE farm_id = ? ORDER BY due_at ASC').all(m[1])
    return json(res, 200, rows.map((r) => ({ id: r.id, title: r.title, dueAt: r.due_at, type: r.type, done: !!r.done })))
  }
  if (m && method === 'POST') {
    const user = requireUser(req, res)
    if (!user) return
    const body = await readBody(req)
    const rid = id()
    db.prepare('INSERT INTO reminders (id, farm_id, title, due_at, type, done, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)').run(
      rid, m[1], String(body.title || 'Reminder').trim(), Number(body.dueAt || now()), String(body.type || 'general'), now(),
    )
    return json(res, 201, { id: rid, title: String(body.title || '').trim(), dueAt: Number(body.dueAt || now()), type: String(body.type || 'general'), done: false })
  }
  m = path.match(/^\/api\/farms\/([a-zA-Z0-9-]+)\/reminders\/([a-zA-Z0-9-]+)$/)
  if (m && method === 'PATCH') {
    const user = requireUser(req, res)
    if (!user) return
    const body = await readBody(req)
    const done = body.done === undefined ? null : body.done ? 1 : 0
    if (done !== null) db.prepare('UPDATE reminders SET done = ? WHERE id = ? AND farm_id = ?').run(done, m[2], m[1])
    return json(res, 200, { ok: true })
  }
  if (m && method === 'DELETE') {
    const user = requireUser(req, res)
    if (!user) return
    db.prepare('DELETE FROM reminders WHERE id = ? AND farm_id = ?').run(m[2], m[1])
    return json(res, 200, { ok: true })
  }

  // expenses
  m = path.match(/^\/api\/farms\/([a-zA-Z0-9-]+)\/expenses$/)
  if (m && method === 'GET') {
    const user = requireUser(req, res)
    if (!user) return
    const rows = db.prepare('SELECT * FROM expenses WHERE farm_id = ? ORDER BY date_at DESC').all(m[1])
    return json(res, 200, rows.map((r) => ({ id: r.id, title: r.title, amount: r.amount, category: r.category, dateAt: r.date_at })))
  }
  if (m && method === 'POST') {
    const user = requireUser(req, res)
    if (!user) return
    const body = await readBody(req)
    const rid = id()
    db.prepare('INSERT INTO expenses (id, farm_id, title, amount, category, date_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
      rid, m[1], String(body.title || 'Expense').trim(), Number(body.amount || 0), String(body.category || 'inputs'), Number(body.dateAt || now()), now(),
    )
    return json(res, 201, { id: rid, title: String(body.title || '').trim(), amount: Number(body.amount || 0), category: String(body.category || 'inputs'), dateAt: Number(body.dateAt || now()) })
  }
  if (m && method === 'DELETE') {
    const user = requireUser(req, res)
    if (!user) return
    db.prepare('DELETE FROM expenses WHERE id = ? AND farm_id = ?').run(url.searchParams.get('id') || '', m[1])
    return json(res, 200, { ok: true })
  }

  // income
  m = path.match(/^\/api\/farms\/([a-zA-Z0-9-]+)\/income$/)
  if (m && method === 'GET') {
    const user = requireUser(req, res)
    if (!user) return
    const rows = db.prepare('SELECT * FROM income WHERE farm_id = ? ORDER BY date_at DESC').all(m[1])
    return json(res, 200, rows.map((r) => ({ id: r.id, title: r.title, amount: r.amount, category: r.category, dateAt: r.date_at })))
  }
  if (m && method === 'POST') {
    const user = requireUser(req, res)
    if (!user) return
    const body = await readBody(req)
    const rid = id()
    db.prepare('INSERT INTO income (id, farm_id, title, amount, category, date_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
      rid, m[1], String(body.title || 'Income').trim(), Number(body.amount || 0), String(body.category || 'sales'), Number(body.dateAt || now()), now(),
    )
    return json(res, 201, { id: rid, title: String(body.title || '').trim(), amount: Number(body.amount || 0), category: String(body.category || 'sales'), dateAt: Number(body.dateAt || now()) })
  }
  if (m && method === 'DELETE') {
    const user = requireUser(req, res)
    if (!user) return
    db.prepare('DELETE FROM income WHERE id = ? AND farm_id = ?').run(url.searchParams.get('id') || '', m[1])
    return json(res, 200, { ok: true })
  }

  // sales
  m = path.match(/^\/api\/farms\/([a-zA-Z0-9-]+)\/sales$/)
  if (m && method === 'GET') {
    const user = requireUser(req, res)
    if (!user) return
    const rows = db.prepare('SELECT * FROM sales WHERE farm_id = ? ORDER BY date_at DESC').all(m[1])
    return json(res, 200, rows.map((r) => ({ id: r.id, crop: r.crop, quantity: r.quantity, unit: r.unit, pricePerUnit: r.price_per_unit, buyer: r.buyer, dateAt: r.date_at })))
  }
  if (m && method === 'POST') {
    const user = requireUser(req, res)
    if (!user) return
    const body = await readBody(req)
    const rid = id()
    const qty = Number(body.quantity || 0)
    const price = Number(body.pricePerUnit || 0)
    const total = qty * price
    db.prepare('INSERT INTO sales (id, farm_id, crop, quantity, unit, price_per_unit, buyer, date_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
      rid, m[1], String(body.crop || 'Crop').trim(), qty, String(body.unit || 'kg'), price, String(body.buyer || '').trim(), Number(body.dateAt || now()), now(),
    )
    // also record the income entry
    db.prepare('INSERT INTO income (id, farm_id, title, amount, category, date_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
      id(), m[1], `Sale: ${String(body.crop || 'Crop').trim()} (${qty} ${body.unit || 'kg'})`, total, 'sales', Number(body.dateAt || now()), now(),
    )
    return json(res, 201, { id: rid, crop: String(body.crop || '').trim(), quantity: qty, unit: String(body.unit || 'kg'), pricePerUnit: price, buyer: String(body.buyer || '').trim(), dateAt: Number(body.dateAt || now()) })
  }
  if (m && method === 'DELETE') {
    const user = requireUser(req, res)
    if (!user) return
    db.prepare('DELETE FROM sales WHERE id = ? AND farm_id = ?').run(url.searchParams.get('id') || '', m[1])
    return json(res, 200, { ok: true })
  }

  // tasks
  m = path.match(/^\/api\/farms\/([a-zA-Z0-9-]+)\/tasks$/)
  if (m && method === 'GET') {
    const user = requireUser(req, res)
    if (!user) return
    const rows = db.prepare('SELECT * FROM tasks WHERE farm_id = ? ORDER BY date_at ASC').all(m[1])
    return json(res, 200, rows.map((r) => ({ id: r.id, title: r.title, zone: r.zone, done: !!r.done, dateAt: r.date_at })))
  }
  if (m && method === 'POST') {
    const user = requireUser(req, res)
    if (!user) return
    const body = await readBody(req)
    const rid = id()
    db.prepare('INSERT INTO tasks (id, farm_id, title, zone, done, date_at, created_at) VALUES (?, ?, ?, ?, 0, ?, ?)').run(
      rid, m[1], String(body.title || 'Task').trim(), String(body.zone || '').trim(), Number(body.dateAt || now()), now(),
    )
    return json(res, 201, { id: rid, title: String(body.title || '').trim(), zone: String(body.zone || '').trim(), done: false, dateAt: Number(body.dateAt || now()) })
  }
  m = path.match(/^\/api\/farms\/([a-zA-Z0-9-]+)\/tasks\/([a-zA-Z0-9-]+)$/)
  if (m && method === 'PATCH') {
    const user = requireUser(req, res)
    if (!user) return
    const body = await readBody(req)
    if (body.done !== undefined) db.prepare('UPDATE tasks SET done = ? WHERE id = ? AND farm_id = ?').run(body.done ? 1 : 0, m[2], m[1])
    return json(res, 200, { ok: true })
  }
  if (m && method === 'DELETE') {
    const user = requireUser(req, res)
    if (!user) return
    db.prepare('DELETE FROM tasks WHERE id = ? AND farm_id = ?').run(m[2], m[1])
    return json(res, 200, { ok: true })
  }

  // ---------- derived intelligence (from the stored farm) ----------
  // Weather / irrigation / alerts are derived from the farm's stored data
  // (simulated values, clearly labelled in the UI). The frontend adds
  // localized insights with its own engines; these endpoints keep the
  // documented API contract real.
  const derived = path.match(/^\/api\/(weather|irrigation|alerts)\/([a-zA-Z0-9-]+)$/)
  if (method === 'GET' && derived) {
    const user = requireUser(req, res)
    if (!user) return
    const row = getFarmRow(derived[2], user.id)
    if (!row) return json(res, 404, { error: 'farm not found' })
    const farm = JSON.parse(row.data)
    if (derived[1] === 'weather') return json(res, 200, { weather: farm.weather, simulated: true })
    if (derived[1] === 'irrigation') {
      return json(res, 200, { days: farm.irrigation, soilMoisturePct: farm.soilMoisturePct, simulated: true })
    }
    return json(res, 200, farm.alerts)
  }

  // GET /api/ai/disease-risk?farm=:id&level=:level — simple 7-day estimate
  if (method === 'GET' && path === '/api/ai/disease-risk') {
    const user = requireUser(req, res)
    if (!user) return
    const farmId = url.searchParams.get('farm') || ''
    const row = getFarmRow(farmId, user.id)
    if (!row) return json(res, 404, { error: 'farm not found' })
    const farm = JSON.parse(row.data)
    let risk = farm.baseDiseaseRiskPct
    const days = farm.weather.map((w) => {
      risk = Math.max(5, Math.min(95, Math.round(risk + (w.humidityPct >= 75 ? 8 : -3) + (w.rainProbPct >= 55 ? 5 : -2))))
      return { dayOffset: w.dayOffset, riskPct: risk, humidityPct: w.humidityPct }
    })
    const first = days[0].riskPct
    const last = days[days.length - 1].riskPct
    const trend = last > first + 8 ? 'increasing' : last < first - 8 ? 'falling' : 'stable'
    return json(res, 200, { days, trend, explanation: 'AI estimate based on humidity and rainfall outlook.', estimated: true })
  }

  // ---------- per-farm scan history (metadata; images stay on device) ----------
  m = path.match(/^\/api\/farms\/([a-zA-Z0-9-]+)\/scans$/)
  if (m && method === 'GET') {
    const user = requireUser(req, res)
    if (!user) return
    const row = getFarmRow(m[1], user.id)
    if (!row) return json(res, 404, { error: 'farm not found' })
    return json(res, 200, JSON.parse(row.data).pastScans || [])
  }
  if (m && method === 'POST') {
    const user = requireUser(req, res)
    if (!user) return
    const row = getFarmRow(m[1], user.id)
    if (!row) return json(res, 404, { error: 'farm not found' })
    const body = await readBody(req)
    const farm = JSON.parse(row.data)
    const scan = {
      id: id(),
      day: Math.max(1, Math.round((now() - row.created_at) / DAY)),
      crop: String(body.crop || farm.crop),
      condition: String(body.condition || 'Healthy'),
      confidence: Number(body.confidence || 0.9),
      severity: String(body.severity || 'Low'),
      risk: String(body.risk || 'Low'),
      note: String(body.note || '').trim(),
    }
    farm.pastScans = [scan, ...(farm.pastScans || [])].slice(0, 20)
    db.prepare('UPDATE farms SET data = ? WHERE id = ?').run(JSON.stringify(farm), m[1])
    return json(res, 201, farm)
  }

  // ---------- serve static dist (production / single deploy) ----------
  if (method === 'GET' && existsSync(DIST)) {
    let filePath = path === '/' ? '/index.html' : path
    const full = join(DIST, filePath)
    if (existsSync(full) && full.startsWith(DIST)) {
      const ext = full.split('.').pop()
      const types = { html: 'text/html', js: 'application/javascript', css: 'text/css', png: 'image/png', svg: 'image/svg+xml', json: 'application/json', webmanifest: 'application/manifest+json' }
      res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' })
      return res.end(readFileSync(full))
    }
    // SPA fallback
    res.writeHead(200, { 'Content-Type': 'text/html' })
    return res.end(readFileSync(join(DIST, 'index.html')))
  }

  return json(res, 404, { error: 'not found', path })
})

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🌱 RythuMitra API server → http://0.0.0.0:${PORT}`)
  console.log(`   DB: ${DB_PATH}`)
  console.log(`   POST /api/auth/signup | /signin | /api/farms | /api/farms/:id/reminders ...`)
})
