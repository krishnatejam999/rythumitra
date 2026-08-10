# 🌱 RYTHUMITRA

> **Your Crop. Your Language. Your AI Mitra.**

RythuMitra is an AI-powered digital farming companion for Indian farmers — an **AI Farm
Intelligence System** built around one core journey:

**Crop photo → AI analysis → disease/stress detection → explainable result → farm context → risk prediction → actionable recommendation → farmer's language.**

This is a **working product prototype**: every farmer gets their own private account and
their own farms on a real server + database. Simulated values (weather, soil, nutrients)
are clearly labelled as demo data.

## ⚡ Quick start

```bash
npm install
npm run server       # API server → http://localhost:8787 (SQLite DB, zero deps)
npm run dev          # app → http://localhost:3000 (Vite proxies /api to 8787)
```

Sign up with a name, phone number and password — you get your own private account, then
create your farm (crop, area, district, state) and RythuMitra builds your **digital farm
twin** around it. Everything you add (reminders, expenses, sales, tasks, scans) is saved
to *your* farm only.

Production build + preview:

```bash
npm run build
npm run preview      # → http://localhost:4173 (served by the API server too)
```

## 🚀 Deploy it yourself

RythuMitra now has two parts:

| Part | What it is | Where it runs |
| --- | --- | --- |
| **API server** (`server/index.mjs`) | Accounts, per-user farms, farmer-tool records — Node + SQLite, **zero npm dependencies** | Any Node host |
| **Frontend** (`dist/`) | The React app | Any static host, or the same server |

### Option A — one Node server (recommended)

The API server also serves the built frontend, so a single process runs everything:

```bash
npm install
npm run build        # outputs dist/
PORT=8787 DB_PATH=/data/rythumitra.db npm run server:prod
```

Point your host at `npm run server:prod`. Works on any Node host (VPS, Railway,
Render, Fly.io, a Raspberry Pi, or a laptop). The SQLite database file is created
automatically at `DB_PATH` (default: `server/rythumitra.db`).

> Back it up by copying the `.db` file — it holds every account and farm record.

### Option B — split frontend + API

Upload `dist/` to any static host (Netlify Drop, Vercel, GitHub Pages…) and set the
API URL on the frontend:

```
VITE_API_URL=https://your-api-host.example/api   # before npm run build
```

SPA fallbacks are already included: Netlify `_redirects`, Vercel `vercel.json`,
`404.html` for everything else. Routing is hash-based (`#/app/...`) and the build
uses relative paths (`base: './'`), so deep links work anywhere.

### 📱 PWA / installable / offline shell

`public/sw.js` + `manifest.webmanifest` + icons make the app installable on phones
on any HTTPS host. The UI shell works offline; live data needs the server connection
(the app shows a friendly message when the server is unreachable).

## 🧭 What's inside

- **Real accounts** — sign up / sign in with phone + password (scrypt-hashed, bearer-token
  sessions). Language preference is remembered per farmer.
- **Your own farms** — create as many farms as you want (7 crops), edit details, or delete
  them. Switching farms switches the entire app's intelligence.
- **Onboarding** — a new farmer is guided to create their first farm before entering the app.
- **Farm Tools (new)** — practical money & field management:
  - **Crop Calendar** — stage timeline + AI suggestions + your own reminders
  - **Expenses & Profit** — income/expense tracking with net-profit summary
  - **Harvest & Sales** — log every sale (qty, unit, price, buyer) with revenue totals
  - **Daily Checklist** — field tasks with per-zone labels and smart suggestions
  - **Seed & Fertilizer Calculator** — area-based seed + NPK/product quantities per crop
- **Real-photo detection** — uploaded photos are analyzed by an **adaptive on-device vision
  pipeline** (auto-adjusts thresholds to the photo's own brightness/contrast), so real field
  photos drive the disease result; bundled photo-style samples are only for exhibitions.
- **Crop Care Library** — searchable reference of 12 common crop problems with symptoms,
  causes and safe non-chemical first steps, in 7 languages
- **Government Schemes** — PM-KISAN, Kisan Credit Card, PMFBY, Soil Health Card, e-NAM
- **Mandi Market** — demo price intelligence for your crop (clearly labelled simulated)
- **Landing page** — premium hero with animated crop scanning visual, judge journey,
  data-fusion diagram, trust section
- **Dashboard** — farm health, disease risk, water, weather risk, expected yield + interactive
  score breakdown
- **Digital Farm Twin** — clickable zone map with per-zone health, risk, issues
- **AI Crop Scanner** — upload / drag & drop / camera / sample photos, animated 6-step pipeline
- **AI Result** — condition, confidence gauge, severity, risk, alternatives, **AI attention
  overlay** (prototype saliency, explicitly not Grad-CAM)
- **Explainability** — "WHY THIS RESULT?" evidence + farm-context factors
- **Multilingual AI** — full UI + AI answers in **English, తెలుగు, हिन्दी, தமிழ், ಕನ್ನಡ,
  मराठी, বাংলা**, with browser text-to-speech (🔊 వినండి)
- **Voice Farmer Mode** — 🎤 ask RythuMitra with browser speech recognition
- **Copilot** — farm-data-aware Q&A (irrigation, weather, disease, nutrients, yield, alerts,
  schemes, market prices) — not a generic chatbot
- **Smart Irrigation · Disease risk forecast · Nutrient status · Yield prediction** — clearly
  labelled AI estimates
- **Alert center** — what happened / why it matters / what to do
- **Farm history** — timeline + past scans (scan history is saved per farm)
- **Architecture & Technology pages** — honest stack with "In use" vs "Planned" labels

## 🛡️ Responsible AI

- Every prediction shows **confidence and alternatives**; 100% is never claimed.
- Predictions are labelled **"Prototype AI inference"** — the demo engine is honest.
- The AI attention overlay is a **prototype saliency map, not real Grad-CAM**.
- No chemical/pesticide **dosage** instructions; farmers are directed to experts.
- Weather, soil and nutrient values are **clearly marked as simulated/demo data**.
- The inference engine is replaceable by a real TensorFlow / PyTorch / ONNX model behind
  the same scan contract without touching the UI.

## 🗂️ Architecture

```
src/
  types/          Data models (mirror the REST API)
  data/           Crop catalog + care/schemes/market reference data
  engine/         Demo AI Engine: image analysis · inference · forecast · copilot NLU · speech
  i18n/           Full dictionaries for 7 languages + provider
  services/       api.ts — real REST client (auth, farms, tools)
  store/          App state, session boot, hash router
  components/     UI kit, charts, scan visual, attention overlay, header/nav, farm form
  pages/          Landing · Login · Onboarding · Dashboard · Twin · Scanner · Result · Copilot ·
                  Alerts · History · Weather · Irrigation · Forecast · Nutrients · Yield ·
                  Care · Schemes · Market · Calendar · Expenses · Sales · Checklist · Calculator ·
                  Architecture · Technology
server/           Node + SQLite API server (auth, farms, farmer tools) — zero deps
data/crops.json   Agronomic crop profiles shared by server + frontend
```

## 🔍 Honesty notes for judges

| Feature | Status |
| --- | --- |
| Accounts & farms | **Real** — Node + SQLite, per-user isolation, editable farms |
| Disease inference | **Demo heuristic engine** (interpretable pixel signals). Pluggable ML path documented. |
| Weather / soil / nutrients | **Simulated demo data**, labelled in the UI. IoT + live APIs are future integration. |
| Attention map | **Prototype saliency overlay** — labelled as not Grad-CAM. |
| Copilot | Rule-based NLU over **live farm data** in 7 languages; LLM-replaceable. |
| Backend | Node + SQLite in production today; FastAPI + PostgreSQL planned for scale. |
