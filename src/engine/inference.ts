// ============================================================
// RYTHUMITRA — DEMO AI ENGINE (prototype inference)
// ------------------------------------------------------------
// IMPORTANT: This is a clearly-labelled DEMO inference system.
// It maps interpretable pixel signals to structured predictions
// and is NOT a trained ML model. The public API (`runScan`)
// matches the shape of a real model inference endpoint, so a
// TensorFlow / PyTorch / ONNX backend can replace this module
// without touching the UI.
// ============================================================

import type {
  AttentionPoint,
  DiseasePrediction,
  Farm,
  Guidance,
  RiskLevel,
  Severity,
  TextRef,
  VisualSignals,
} from '../types'
import { analyzeCanvas, generateAttention } from './imageAnalysis'
import { CONDITION_NAMES } from '../data/seeds'

interface ConditionSpec {
  id: string
  score: (s: VisualSignals) => number
  why: string[]
  do: string[]
  monitor: string[]
}

const spotDensity = (s: VisualSignals) => Math.min(s.spotCount / 30, 1)

const CONDITIONS: Record<string, ConditionSpec[]> = {
  tomato: [
    {
      id: 'healthy',
      score: (s) =>
        clamp(0.38 + s.greenRatio * 1.35 - (s.brownRatio * 3.2 + s.yellowRatio * 1.5 + spotDensity(s) * 0.9)),
      why: [
        'The leaf is mostly uniform green with no significant lesions.',
        'Colour and texture look within a healthy range.',
      ],
      do: [
        'Keep the current watering and canopy routine.',
        'Continue regular field monitoring.',
        'Rescan weekly or after any weather change.',
      ],
      monitor: ['Watch for early yellowing or spots.', 'Check after rain events.'],
    },
    {
      id: 'earlyBlight',
      score: (s) =>
        clamp(0.12 + s.brownRatio * 2.3 + spotDensity(s) * 1.35 - s.yellowRatio * 1.2 - s.greenRatio * 0.35),
      why: [
        'Early Blight is favoured by warm, humid weather and spreads through water splash.',
        'Concentric-ring lesions with yellow halos match its typical pattern.',
      ],
      do: [
        'Remove and safely dispose of affected lower leaves.',
        'Improve airflow between plants — avoid a dense canopy.',
        'Water at the base of plants in the morning, never in the evening.',
      ],
      monitor: ['Check lower leaves every 2 days for new dark spots.', 'Rescan in 3–4 days to track spread.'],
    },
    {
      id: 'lateBlight',
      score: (s) => clamp(s.brownRatio * 1.7 + s.darkRatio * 2.5 - s.greenRatio * 1.3),
      why: [
        'Late Blight thrives in cool, very wet conditions and spreads fast.',
        'Dark, water-soaked patches are typical of late-stage infection.',
      ],
      do: [
        'Isolate affected plants to slow the spread.',
        'Avoid all overhead watering while symptoms are active.',
        'Consult an agricultural expert quickly — this disease spreads fast.',
      ],
      monitor: ['Watch new growth daily for dark lesions.', 'Check neighbouring plants within 10 metres.'],
    },
    {
      id: 'leafSpot',
      score: (s) => clamp(spotDensity(s) * 1.05 + s.brownRatio * 0.85 - 0.22),
      why: [
        'Small spots often come from fungal spores spread by rain splash.',
        'Dense foliage and poor airflow help it establish.',
      ],
      do: ['Remove heavily spotted leaves.', 'Space plants for better airflow.', 'Avoid evening irrigation.'],
      monitor: ['Count new spots on 10 leaves every few days.', 'Rescan in 3–4 days.'],
    },
    {
      id: 'yellowLeafCurl',
      score: (s) => clamp(s.yellowRatio * 2.7 - s.greenRatio * 0.85),
      why: [
        'Leaf curling and yellowing can indicate virus infection or whitefly pressure.',
        'Hot, dry weather often increases whitefly activity.',
      ],
      do: [
        'Inspect the underside of leaves for small whiteflies.',
        'Remove severely affected plants and dispose of them.',
        'Seek expert advice for vector management.',
      ],
      monitor: ['Watch young leaves for new curling.', 'Check for sticky honeydew on leaves.'],
    },
    {
      id: 'nutrientStress',
      score: (s) => clamp(s.yellowRatio * 2.1 + s.meanLightness * 0.08 - s.texture * 0.8 - s.brownRatio * 1.5),
      why: [
        'Uniform yellowing of older leaves often means nitrogen deficiency.',
        'Low nutrient readings on this farm support this.',
      ],
      do: [
        'Get a soil test before changing fertilizer.',
        'Follow the soil-test-based nutrient plan.',
        'Avoid over-watering, which washes out nutrients.',
      ],
      monitor: ['Watch whether yellowing spreads to new leaves.', 'Rescan after fertilizer adjustment.'],
    },
  ],
  rice: [
    {
      id: 'healthy',
      score: (s) => clamp(0.4 + s.greenRatio * 1.4 - (s.brownRatio * 3.4 + s.yellowRatio * 1.6 + spotDensity(s))),
      why: [
        'The leaf is mostly uniform green with no significant lesions.',
        'Colour and texture look within a healthy range.',
      ],
      do: [
        'Keep the current water and nutrient routine.',
        'Continue regular field monitoring.',
        'Rescan weekly or after any weather change.',
      ],
      monitor: ['Watch for early yellowing or spots.', 'Check after rain events.'],
    },
    {
      id: 'leafBlast',
      score: (s) => clamp(0.1 + s.brownRatio * 1.9 + s.darkRatio * 1.1 + spotDensity(s) * 1.1 - s.greenRatio * 0.4),
      why: [
        'Leaf Blast is favoured by high humidity and dense planting.',
        'Spindle-shaped lesions with grey centres are characteristic.',
      ],
      do: [
        'Drain the field briefly to reduce humidity in the canopy.',
        'Avoid excessive nitrogen application.',
        'Consult an expert if lesions spread to the stem.',
      ],
      monitor: ['Check leaf junctions for new lesions.', 'Rescan after rainy days.'],
    },
    {
      id: 'brownSpot',
      score: (s) => clamp(spotDensity(s) * 1.5 + s.brownRatio * 1.1 - s.greenRatio * 0.5),
      why: [
        'Brown Spot often appears in nutrient-poor, water-stressed rice.',
        'Prolonged leaf wetness helps it spread.',
      ],
      do: [
        'Improve soil fertility through a tested nutrient plan.',
        'Maintain steady shallow water depth.',
        'Remove heavily affected leaves.',
      ],
      monitor: ['Watch older leaves first.', 'Rescan in 4–5 days.'],
    },
    {
      id: 'bacterialBlight',
      score: (s) => clamp(s.yellowRatio * 1.9 + s.texture * 1.6 - s.greenRatio * 0.9),
      why: [
        'Bacterial blight is spread by water and wind during rain.',
        'Water-soaked streaks along the leaf veins are a key sign.',
      ],
      do: [
        'Drain fields to reduce standing water.',
        'Avoid working in the field while leaves are wet.',
        'Use resistant varieties next season.',
      ],
      monitor: ['Check new leaves for yellow streaks.', 'Watch the weather for heavy rain events.'],
    },
    {
      id: 'nutrientStress',
      score: (s) => clamp(s.yellowRatio * 2.1 + s.meanLightness * 0.08 - s.texture * 0.8 - s.brownRatio * 1.5),
      why: [
        'Uniform yellowing of older leaves often means nitrogen deficiency.',
        'Low nutrient readings on this farm support this.',
      ],
      do: [
        'Get a soil test before changing fertilizer.',
        'Follow the soil-test-based nutrient plan.',
        'Maintain balanced water depth.',
      ],
      monitor: ['Watch whether yellowing spreads to new leaves.', 'Rescan after fertilizer adjustment.'],
    },
  ],
  cotton: [
    {
      id: 'healthy',
      score: (s) => clamp(0.4 + s.greenRatio * 1.4 - (s.brownRatio * 3.4 + s.yellowRatio * 1.6 + spotDensity(s))),
      why: ['The leaf is mostly uniform green with no significant lesions.', 'Colour and texture look healthy.'],
      do: ['Keep the current routine.', 'Continue field monitoring.', 'Rescan weekly or after any weather change.'],
      monitor: ['Watch for early yellowing or spots.', 'Check after heat waves.'],
    },
    {
      id: 'leafCurlVirus',
      score: (s) => clamp(s.yellowRatio * 2.3 + s.texture * 2.4 - s.greenRatio * 1.0),
      why: [
        'Cotton leaf curl is a virus spread by whiteflies.',
        'Curled, thickened leaves and stunted growth are typical.',
      ],
      do: [
        'Control whitefly populations — remove weeds that host them.',
        'Remove and destroy infected plants.',
        'Seek expert advice on vector control.',
      ],
      monitor: ['Check new leaves weekly for curling.', 'Monitor whitefly numbers on yellow sticky traps.'],
    },
    {
      id: 'bacterialBlight',
      score: (s) => clamp(s.brownRatio * 1.6 + s.darkRatio * 1.3 - s.greenRatio * 0.9),
      why: ['Angular water-soaked spots are typical of bacterial blight.', 'Spread increases with wind-blown rain.'],
      do: [
        'Avoid overhead irrigation during active symptoms.',
        'Remove and destroy affected leaves.',
        'Use resistant varieties next season.',
      ],
      monitor: ['Check new leaves for angular spots.', 'Rescan after windy, rainy days.'],
    },
    {
      id: 'nutrientStress',
      score: (s) => clamp(s.yellowRatio * 2.1 + s.meanLightness * 0.08 - s.texture * 0.8 - s.brownRatio * 1.5),
      why: [
        'Interveinal yellowing can indicate nitrogen or micronutrient stress.',
        'Low nutrient readings on this farm support this.',
      ],
      do: [
        'Get a soil test before changing fertilizer.',
        'Follow the soil-test-based nutrient plan.',
        'Protect young bolls from water stress.',
      ],
      monitor: ['Watch whether yellowing spreads to new leaves.', 'Rescan after fertilizer adjustment.'],
    },
  ],
}

const SUSCEPTIBLE_STAGES: Partial<Record<string, string[]>> = {
  earlyBlight: ['Flowering', 'Fruiting'],
  lateBlight: ['Flowering', 'Fruiting'],
  leafBlast: ['Tillering', 'Panicle'],
  leafCurlVirus: ['Boll formation'],
}

function clamp(v: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, v))
}

export interface ScanInput {
  imageDataUrl: string
  farm: Farm
}

export interface ScanOutput {
  prediction: DiseasePrediction
  signals: VisualSignals
}

// ------------------------------------------------------------
// Public inference API — the seam where a real ML backend plugs in
// ------------------------------------------------------------
export async function runScan(input: ScanInput): Promise<ScanOutput> {
  const { imageDataUrl, farm } = input

  // decode for analysis
  const img = await decodeDataUrl(imageDataUrl)
  const c = document.createElement('canvas')
  c.width = 200
  c.height = 200
  const ctx = c.getContext('2d')!
  ctx.drawImage(img, 0, 0, 200, 200)
  const signals = analyzeCanvas(c)
  const attention = generateAttention(signals)

  const pool = CONDITIONS[farm.crop.toLowerCase()] ?? CONDITIONS.tomato
  const scores = pool.map((spec) => ({ spec, raw: spec.score(signals) }))
  const boosted = scores.map(({ spec, raw }) => ({ spec, score: Math.pow(clamp(raw), 1.25) }))
  boosted.sort((a, b) => b.score - a.score)

  const top = boosted[0]
  const isHealthy = top.spec.id === 'healthy' || top.score < 0.26
  const conditionSpec = isHealthy ? pool.find((cnd) => cnd.id === 'healthy')! : top.spec

  const confidence = isHealthy
    ? clamp(0.84 + signals.greenRatio * 0.12)
    : clamp(0.6 + top.score * 0.34)
  const confPct = Math.round(confidence * 100)
  const conditionId = conditionSpec.id
  const condition = CONDITION_NAMES[conditionId] ?? conditionSpec.id

  const affectedAreaPct = isHealthy
    ? Math.round(clamp(signals.affectedAreaPct / 6, 0.5, 4) * 10) / 10
    : Math.round(clamp(signals.affectedAreaPct * (0.85 + signals.spotCount * 0.004), 5, 82) * 10) / 10

  const severity: Severity = isHealthy
    ? 'Low'
    : affectedAreaPct < 8
      ? 'Low'
      : affectedAreaPct < 24
        ? 'Moderate'
        : 'High'

  const risk = computeRisk(farm, severity, conditionId, isHealthy)
  const alternatives = computeAlternatives(boosted, confPct, isHealthy)

  const prediction: DiseasePrediction = {
    scanId: `scan-${Date.now()}`,
    crop: farm.crop,
    condition,
    conditionId,
    confidence: confPct / 100,
    severity,
    risk,
    affectedAreaPct,
    alternatives,
    evidence: buildEvidence(signals, condition, conditionId),
    farmContextFactors: buildFarmContext(farm, conditionId),
    attention,
    guidance: buildGuidance(conditionSpec, signals, farm, condition, isHealthy),
    imageDataUrl,
    prototypeInference: true,
  }

  return { prediction, signals }
}

// ------------------------------------------------------------
// Risk estimation
// ------------------------------------------------------------
function computeRisk(farm: Farm, severity: Severity, conditionId: string, healthy: boolean): RiskLevel {
  if (healthy) return farm.baseRisk === 'High' ? 'Medium' : farm.baseRisk === 'Critical' ? 'High' : farm.baseRisk === 'Medium' ? 'Low' : 'Low'
  const hum = Math.max(farm.weather[0].humidityPct, farm.weather[1].humidityPct)
  const rain = Math.max(farm.weather[0].rainProbPct, farm.weather[1].rainProbPct)
  let score = 0
  score += severity === 'High' ? 2.3 : severity === 'Moderate' ? 1.6 : 0.5
  score += hum >= 80 ? 1.5 : hum >= 65 ? 0.9 : 0.3
  score += rain >= 55 ? 1.1 : rain >= 30 ? 0.5 : 0.2
  score += farm.baseRisk === 'High' ? 0.9 : farm.baseRisk === 'Medium' ? 0.4 : 0.1
  score += SUSCEPTIBLE_STAGES[conditionId]?.includes(farm.growthStage) ? 0.5 : 0.1
  if (score >= 6.4) return 'Critical'
  if (score >= 3.6) return 'High'
  if (score >= 2.1) return 'Medium'
  return 'Low'
}

function computeAlternatives(
  boosted: { spec: ConditionSpec; score: number }[],
  confPct: number,
  isHealthy: boolean,
): { condition: string; confidence: number }[] {
  const result: { condition: string; confidence: number }[] = []
  let leftovers = Math.max(0, 100 - confPct)

  if (!isHealthy) {
    const healthyShare = Math.round(clamp(0.02 + (1 - confPct / 100) * 0.1, 0, 0.08) * 100)
    if (healthyShare > 0 && leftovers - healthyShare >= 2) {
      result.push({ condition: CONDITION_NAMES.healthy, confidence: healthyShare })
      leftovers -= healthyShare
    }
  }

  const topId = boosted[0].spec.id
  const others = boosted.filter((b) => b.spec.id !== 'healthy' && b.spec.id !== topId).slice(0, 2)
  const weights = others.map((b) => Math.pow(b.score, 1.4) + 0.02)
  const wSum = weights.reduce((a, b) => a + b, 0)
  if (wSum > 0) {
    for (let i = 0; i < others.length && leftovers >= 2 && result.length < 2; i++) {
      const share = Math.min(leftovers, Math.max(1, Math.round((weights[i] / wSum) * leftovers)))
      if (share >= 2) {
        result.push({ condition: CONDITION_NAMES[others[i].spec.id] ?? others[i].spec.id, confidence: share })
        leftovers -= share
      }
    }
  }
  return result
}

// ------------------------------------------------------------
// Explainability: evidence + farm context refs
// ------------------------------------------------------------
function buildEvidence(
  s: VisualSignals,
  condition: string,
  conditionId: string,
): TextRef[] {
  const refs: TextRef[] = []
  if (conditionId !== 'healthy') {
    if (s.spotCount > 0) refs.push({ key: 'weFound.spots' })
    if (s.yellowRatio > 0.05 || s.brownRatio > 0.03) refs.push({ key: 'weFound.discolour' })
    refs.push({ key: 'weFound.area', vars: { pct: Math.round(s.affectedAreaPct) } })
    refs.push({ key: 'weFound.pattern', vars: { condition } })
    if (s.clusterCount >= 2) refs.push({ key: 'why.spread' })
  } else {
    refs.push({ text: 'No lesion-like regions were found — the leaf appears mostly uniform and green.' })
    refs.push({ text: 'Colour distribution is consistent with a healthy leaf in this demo analysis.' })
  }
  return refs
}

function buildFarmContext(farm: Farm, conditionId: string): TextRef[] {
  const refs: TextRef[] = []
  const hum = Math.max(farm.weather[0].humidityPct, farm.weather[1].humidityPct)
  const rain = Math.max(farm.weather[0].rainProbPct, farm.weather[1].rainProbPct)
  if (conditionId !== 'healthy') {
    if (hum >= 70) refs.push({ key: 'why.humidity' })
    if (rain >= 40) refs.push({ key: 'why.rain' })
    if (SUSCEPTIBLE_STAGES[conditionId]?.includes(farm.growthStage)) refs.push({ key: 'why.stage' })
  }
  return refs
}

function buildGuidance(
  spec: ConditionSpec,
  s: VisualSignals,
  farm: Farm,
  condition: string,
  isHealthy: boolean,
): Guidance {
  const weFound: TextRef[] = []
  if (!isHealthy) {
    if (s.spotCount > 0) weFound.push({ key: 'weFound.spots' })
    if (s.yellowRatio > 0.05) weFound.push({ key: 'weFound.discolour' })
    weFound.push({ key: 'weFound.area', vars: { pct: Math.round(s.affectedAreaPct) } })
    weFound.push({ key: 'weFound.pattern', vars: { condition } })
  } else {
    weFound.push({ text: 'The leaf appears uniform green with no significant lesions.' })
  }

  const whyHappening: TextRef[] = spec.why.map((t) => ({ text: t }))
  const hum = Math.max(farm.weather[0].humidityPct, farm.weather[1].humidityPct)
  const rain = Math.max(farm.weather[0].rainProbPct, farm.weather[1].rainProbPct)
  if (!isHealthy) {
    if (hum >= 70) whyHappening.push({ key: 'why.humidity' })
    if (rain >= 40) whyHappening.push({ key: 'why.rain' })
  }

  // localized generic advice first, then condition-specific (English) detail
  const whatToDo: TextRef[] = [
    { key: 'adv.inspectLeaves' },
    { key: 'adv.watchHumidity' },
    { key: 'adv.checkNeighbors' },
    ...spec.do.map((t) => ({ text: t })),
  ]

  const whatToMonitor: TextRef[] = [
    ...spec.monitor.map((t) => ({ text: t })),
    { key: 'adv.repeatScan' },
  ]

  return { weFound, whyHappening, whatToDo, whatToMonitor, consultExpert: !isHealthy }
}

function decodeDataUrl(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('decode-failed'))
    img.src = dataUrl
  })
}

export type { AttentionPoint }
