// ============================================================
// RYTHUMITRA — Forecasting & Insight Engine
// All outputs are AI ESTIMATES clearly labelled as such.
// ============================================================

import type { Farm, RiskForecast, RiskLevel } from '../types'

const PROFILES: Record<string, number[]> = {
  Low: [8, 10, 14, 18, 14, 10, 8],
  Medium: [12, 18, 30, 42, 36, 26, 18],
  High: [18, 26, 42, 58, 68, 57, 43],
  Critical: [30, 42, 58, 72, 80, 70, 55],
}

export function buildRiskForecast(farm: Farm, level: RiskLevel): RiskForecast {
  const profile = PROFILES[level] ?? PROFILES.Medium
  const avgHum = farm.weather.reduce((a, w) => a + w.humidityPct, 0) / farm.weather.length
  const days = farm.weather.map((w, i) => {
    const humDelta = (w.humidityPct - avgHum) / 100
    const v = Math.round(clamp(profile[i] + humDelta * 60, 4, 95))
    return { dayOffset: i, riskPct: v, humidityPct: w.humidityPct }
  })

  let trend: RiskForecast['trend'] = 'stable'
  const first3 = (days[0].riskPct + days[1].riskPct + days[2].riskPct) / 3
  const last3 = (days[4].riskPct + days[5].riskPct + days[6].riskPct) / 3
  if (last3 - first3 > 8) trend = 'increasing'
  else if (first3 - last3 > 8) trend = 'falling'

  return {
    days,
    trend,
    explanation: '',
  }
}

export function riskTrendKey(forecast: RiskForecast): string {
  return forecast.trend === 'increasing'
    ? 'fc.increasing'
    : forecast.trend === 'falling'
      ? 'fc.falling'
      : 'fc.stable'
}

export interface WeatherInsight {
  key: string
  tone: 'info' | 'success' | 'warn'
}

export function buildWeatherInsights(farm: Farm): WeatherInsight[] {
  const insights: WeatherInsight[] = []
  const next48h = farm.weather.slice(0, 2)
  const maxHum = Math.max(...next48h.map((w) => w.humidityPct))
  const maxRain = Math.max(...next48h.map((w) => w.rainProbPct))
  if (maxHum >= 75) insights.push({ key: 'weather.insight1', tone: 'warn' })
  if (maxRain >= 55) insights.push({ key: 'weather.insight2', tone: 'warn' })
  if (maxRain >= 55 && farm.soilMoisturePct > 55) insights.push({ key: 'weather.insight3', tone: 'success' })
  return insights
}

export function irrigationRationale(farm: Farm): { label: string; tone: 'danger' | 'success' | 'warn' }[] {
  const d0 = farm.weather[0]
  const d1 = farm.weather[1]
  const rec = farm.irrigation[0]?.recommendation ?? 'irrigate'
  const items: { label: string; tone: 'danger' | 'success' | 'warn' }[] = []
  if (rec === 'no') {
    if (Math.max(d0.rainProbPct, d1.rainProbPct) >= 55) {
      items.push({ label: 'rain-morning', tone: 'success' })
    }
  }
  if (d1.rainProbPct >= 50 && farm.soilMoisturePct > 60) {
    items.push({ label: 'rain-expected', tone: 'success' })
  }
  if (d0.humidityPct >= 78) {
    items.push({ label: 'high-humidity', tone: 'warn' })
  }
  return items
}

function clamp(v: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, v))
}
