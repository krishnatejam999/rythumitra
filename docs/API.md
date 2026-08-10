# RythuMitra — REST API

The frontend talks to a service layer (`src/services/api.ts`) that mirrors this API exactly.
Two interchangeable backends provide it:

| Backend | How to run | Notes |
| --- | --- | --- |
| Reference Node server | `npm run server` (port 8787) | Seeded demo data, embedded predictions |
| In-browser Demo AI Engine | automatic fallback | Same response shapes, runs with zero backend |

The web app pings `GET /api/health` on boot and switches to the API server when reachable
(Vite proxies `/api` → `localhost:8787` in dev). In production, point the same endpoints at
a FastAPI + PostgreSQL backend — the frontend does not need to change.

## Endpoints

### `GET /api/health`
Health probe used for auto-detection.

```json
{ "ok": true, "mode": "reference-server", "service": "rythumitra-api" }
```

### `POST /api/ai/scan`
Analyze a crop photo and return a structured prediction.

Request:
```json
{ "imageDataUrl": "data:image/jpeg;base64,...", "farmId": "tomato" }
```

Response (`prediction`):
```json
{
  "prediction": {
    "scanId": "scan-1723...",
    "crop": "Tomato",
    "condition": "Early Blight",
    "conditionId": "earlyBlight",
    "confidence": 0.91,
    "severity": "Moderate",
    "risk": "High",
    "affectedAreaPct": 18,
    "alternatives": [{ "condition": "Leaf Spot", "confidence": 6 }],
    "evidence": [{ "key": "weFound.spots" }],
    "farmContextFactors": [{ "key": "why.humidity" }],
    "attention": [{ "x": 0.36, "y": 0.48, "r": 0.16, "intensity": 0.9 }],
    "prototypeInference": true
  }
}
```

> **Honesty contract:** `prototypeInference: true` means this came from the demo engine /
> seeded reference server — never present a simulated result as a trained-model output.
> A real TensorFlow / PyTorch / ONNX inference service should replace the engine behind this
> same endpoint.

### `POST /api/ai/disease-risk?farm=:id&level=:level`
7-day disease-risk forecast.

```json
{
  "days": [{ "dayOffset": 0, "riskPct": 18, "humidityPct": 64 }],
  "trend": "increasing",
  "explanation": ""
}
```

### `GET /api/farm/:id`
Full farm document (zones, weather, irrigation, nutrients, yield, alerts, events, past scans).

### `GET /api/weather/:farmId`
```json
{ "weather": [...], "insights": [{ "key": "weather.insight1", "tone": "warn" }], "simulated": true }
```

### `GET /api/irrigation/:farmId`
```json
{ "days": [...], "soilMoisturePct": 71, "rationale": [], "simulated": true }
```

### `GET /api/alerts/:farmId`
Array of alerts (`{ id, level, type, title, message, why, action, timeLabel }`).

### `POST /api/copilot`
```json
{ "farmId": "tomato", "question": "రేపు నీళ్లు పెట్టాలా?", "language": "te" }
```
→ `{ "text": "...", "intent": "irrigation" }`

### `POST /api/farms` · `POST /api/farms/:id/events`
Farm creation and event logging (used by the future backend; demo seeds provide initial data).

## Data models

Defined in `src/types/index.ts`: `Farm`, `FarmZone`, `Crop`, `CropScan`, `DiseasePrediction`,
`WeatherRecord`, `IrrigationDay`, `NutrientStatus`, `AlertItem`, `FarmEvent`, `RiskForecast`,
`ChatMessage`, `Language` (`en | te | hi | ta | kn | mr | bn`).

## Production architecture (future)

```
Crop photo ─► Image preprocessing (OpenCV) ─► ML inference (Python / ONNX) ─► classification
                                                    │
Weather APIs + IoT (MQTT/LoRaWAN) + satellite/drone imagery ─► Farm Context Engine
                                                    │
                              Risk prediction ─► Recommendation Engine ─► Multilingual AI ─► Farmer
```
