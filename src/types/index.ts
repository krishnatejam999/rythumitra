// ============================================================
// RYTHUMITRA — Data Models
// Structured models aligned with the REST API and the long-term
// backend (FastAPI + PostgreSQL). The frontend demo engine
// implements these shapes so a real backend can be swapped in
// without redesigning the UI.
// ============================================================

export type Language = 'en' | 'te' | 'hi' | 'ta' | 'kn' | 'mr' | 'bn'

export type Severity = 'Low' | 'Moderate' | 'High'
export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical'
export type ZoneStatus = 'healthy' | 'warning' | 'critical'
export type GrowthStage =
  | 'Vegetative'
  | 'Flowering'
  | 'Fruiting'
  | 'Tillering'
  | 'Panicle'
  | 'Boll formation'
  | 'Maturity'
  | 'Transplanting'
  | 'Ripening'

export type NutrientLevel = 'Low' | 'Normal' | 'Optimal'
export type WaterStatus = 'Good' | 'Fair' | 'Stress'

export interface HealthBreakdown {
  crop: number
  water: number
  disease: number
  weather: number
  nutrient: number
}

export interface FarmZone {
  id: string
  label: string // "Zone A"
  cropHealth: number
  diseaseRisk: RiskLevel
  waterStress: 'None' | 'Low' | 'Medium' | 'High'
  status: ZoneStatus
  issues: string[]
  areaPct: number // share of total area
}

export type WeatherCondition =
  | 'Clear'
  | 'Partly Cloudy'
  | 'Cloudy'
  | 'Rain'
  | 'Thunderstorm'
  | 'Haze'
  | 'Overcast'

export interface WeatherRecord {
  dayOffset: number // 0 = today
  tempC: number
  humidityPct: number
  rainProbPct: number
  windKph: number
  condition: WeatherCondition
}

export interface IrrigationDay {
  dayOffset: number
  rainProbPct: number
  soilMoisturePct: number
  cropRequirement: 'Low' | 'Moderate' | 'High'
  recommendation: 'irrigate' | 'light' | 'no'
  amountMm: number
}

export interface NutrientStatus {
  nitrogen: NutrientLevel
  phosphorus: NutrientLevel
  potassium: NutrientLevel
}

export interface YieldEstimate {
  unit: string // "tons"
  current: number
  bestCase: number
  riskAdjusted: number
  factors: { label: string; weightPct: number; impact: 'positive' | 'negative' | 'neutral' }[]
}

export type AlertLevel = 'high' | 'medium' | 'info'
export type AlertType = 'disease' | 'irrigation' | 'weather' | 'crop' | 'nutrient' | 'system'

export interface AlertItem {
  id: string
  level: AlertLevel
  type: AlertType
  title: string
  message: string
  why: string
  action: string
  timeLabel: string // "2h ago" / localized
  read: boolean
}

export interface FarmEvent {
  id: string
  day: number // day number since farm creation
  title: string
  description: string
  type: 'farm' | 'scan' | 'risk' | 'irrigation' | 'weather' | 'health' | 'system'
}

export interface PastScan {
  id: string
  day: number
  crop: string
  condition: string
  confidence: number
  severity: Severity
  risk: RiskLevel
  note: string
}

// ---------- AI / Scan models ----------

export interface AttentionPoint {
  x: number // 0..1 relative to image
  y: number
  r: number // radius 0..0.5
  intensity: number // 0..1
}

export interface VisualSignals {
  greenRatio: number
  yellowRatio: number
  brownRatio: number
  darkRatio: number
  spotCount: number
  clusterCount: number
  texture: number // mean local gradient
  meanLightness: number
  meanSaturation: number
  affectedAreaPct: number // estimated % of visible leaf area affected
}

export interface ConditionAlternative {
  condition: string
  confidence: number
}

// A piece of text that is either an i18n key (with optional vars)
// or raw display text (used for condition-specific English bullets).
export interface TextRef {
  key?: string
  text?: string
  vars?: Record<string, string | number>
}

export interface Guidance {
  weFound: TextRef[]
  whyHappening: TextRef[]
  whatToDo: TextRef[] // localized generic advice + condition bullets
  whatToMonitor: TextRef[]
  consultExpert: boolean
}

export interface DiseasePrediction {
  scanId: string
  crop: string
  condition: string // display name (Latin, e.g. "Early Blight")
  conditionId: string
  confidence: number // 0..1
  severity: Severity
  risk: RiskLevel
  affectedAreaPct: number
  alternatives: ConditionAlternative[]
  evidence: TextRef[]
  farmContextFactors: TextRef[]
  attention: AttentionPoint[]
  guidance: Guidance
  imageDataUrl: string
  prototypeInference: boolean
}

export interface CropScan {
  id: string
  farmId: string
  timestamp: number
  imageDataUrl: string
  thumbnail: string
  status: 'analyzing' | 'complete' | 'error'
  error?: string
  result?: DiseasePrediction
}

export interface ChatMessage {
  id: string
  role: 'user' | 'mitra'
  text: string
  intent?: string
  time: number
}

export interface Farm {
  id: string
  name: string
  district: string
  state: string
  crop: string
  areaAcres: number
  growthStage: GrowthStage
  daysToHarvest: number
  healthScore: number
  healthBreakdown: HealthBreakdown
  zones: FarmZone[]
  weather: WeatherRecord[]
  irrigation: IrrigationDay[]
  soilMoisturePct: number
  nutrients: NutrientStatus
  yield: YieldEstimate
  alerts: AlertItem[]
  events: FarmEvent[]
  pastScans: PastScan[]
  baseRisk: RiskLevel
  baseDiseaseRiskPct: number
  emoji: string
  accent: string
}

export interface RiskForecastDay {
  dayOffset: number
  riskPct: number
  humidityPct: number
}

export interface RiskForecast {
  days: RiskForecastDay[]
  trend: 'increasing' | 'stable' | 'falling'
  explanation: string
}

export interface CopilotRequest {
  farmId: string
  question: string
  language: Language
}

export interface Toast {
  id: string
  text: string
  tone: 'info' | 'success' | 'warn'
}

export interface UserProfile {
  id?: string
  name: string
  phone: string
  lang: Language
}

// ---------- Farmer tool models (persisted per farm on the server) ----------

export interface ReminderItem {
  id: string
  title: string
  dueAt: number
  type: 'fertilize' | 'irrigate' | 'pest' | 'harvest' | 'general'
  done: boolean
}

export interface ExpenseItem {
  id: string
  title: string
  amount: number
  category: string
  dateAt: number
}

export interface IncomeItem {
  id: string
  title: string
  amount: number
  category: string
  dateAt: number
}

export interface SaleItem {
  id: string
  crop: string
  quantity: number
  unit: string
  pricePerUnit: number
  buyer: string
  dateAt: number
}

export interface TaskItem {
  id: string
  title: string
  zone: string
  done: boolean
  dateAt: number
}
