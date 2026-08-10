import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Info,
  MessageSquareText,
  ScanLine,
  ShieldAlert,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n, LANGUAGES } from '../i18n'
import { Badge, Button, Card, SectionHeader } from '../components/ui'
import { Gauge, HBarList, SevenDayBars } from '../components/Charts'
import { AttentionOverlay } from '../components/AttentionOverlay'
import { buildRiskForecast } from '../engine/forecast'
import { speak, stopSpeaking } from '../engine/speech'
import type { TextRef } from '../types'
import { cn } from '../lib/cn'

function renderRef(ref: TextRef, t: (k: string, v?: Record<string, string | number>) => string): string {
  return ref.text ?? t(ref.key ?? '', ref.vars)
}

export function Result() {
  const { t, lang } = useI18n()
  const { farm, latestScan, navigate, scrollSignal, toast } = useApp()
  const [showAttention, setShowAttention] = useState(true)
  const [speaking, setSpeaking] = useState(false)
  const attentionRef = useRef<HTMLDivElement>(null)
  const actionRef = useRef<HTMLDivElement>(null)

  const prediction = latestScan?.result

  // auto-scroll targets driven by the EXPO demo / understand button
  useEffect(() => {
    if (!scrollSignal) return
    if (scrollSignal.target === 'attention' && attentionRef.current) {
      attentionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    if (scrollSignal.target === 'recommendation' && actionRef.current) {
      actionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [scrollSignal])

  const forecast = useMemo(() => (prediction ? buildRiskForecast(farm, prediction.risk) : null), [farm, prediction])

  if (!prediction || !latestScan) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24 text-center animate-fadeUp">
        <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-brand-100 text-brand-600">
          <ScanLine className="h-8 w-8" />
        </span>
        <h2 className="font-display text-2xl font-extrabold text-navy-950">{t('scan.title')}</h2>
        <p className="max-w-sm text-sm text-forest-600">{t('hist.noScans')}</p>
        <Button size="lg" onClick={() => navigate('scan')}>
          <ScanLine className="h-4 w-4" />
          {t('cta.scanMyCrop')}
        </Button>
      </div>
    )
  }

  const speechLang = LANGUAGES.find((l) => l.code === lang)?.speech ?? 'en-IN'
  const riskTone = prediction.risk === 'Low' ? 'success' : prediction.risk === 'Medium' ? 'warn' : 'danger'
  const intro = t('result.intro', { crop: farm.crop, condition: prediction.condition })

  const toggleSpeak = () => {
    if (speaking) {
      stopSpeaking()
      setSpeaking(false)
      return
    }
    const text = [
      intro,
      t('info.whatToDo'),
      ...prediction.guidance.whatToDo.slice(0, 3).map((r) => renderRef(r, t)),
    ].join('. ')
    const ok = speak(text, speechLang)
    if (!ok) toast(t('cop.ttsUnavailable'), 'warn')
    setSpeaking(ok)
  }

  const copyResult = async () => {
    const summary = [
      `${t('result.title')}: ${farm.crop} — ${prediction.condition}`,
      `${t('result.confidence')}: ${Math.round(prediction.confidence * 100)}%`,
      `${t('result.severity')}: ${t(`sev.${prediction.severity.toLowerCase()}`)}`,
      `${t('result.risk')}: ${t(`risk.${prediction.risk.toLowerCase()}`)}`,
      `${t('result.affectedArea')}: ${prediction.affectedAreaPct}%`,
    ].join('\n')
    try {
      await navigator.clipboard.writeText(summary)
      toast(t('result.copied'), 'success')
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="animate-fadeUp">
      {/* header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-navy-950 sm:text-3xl">{t('result.title')}</h1>
            <Badge tone="cyan">{t('result.badge')}</Badge>
          </div>
          <p className="mt-1 text-sm text-forest-600">
            {farm.emoji} {farm.name} · {farm.crop} · {t('common.today')}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={copyResult} title={t('result.copied')}>
            <Copy className="h-4 w-4" />
          </Button>
          <Button onClick={toggleSpeak} variant="secondary">
            {speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            {speaking ? t('result.stop') : t('result.listen')}
          </Button>
        </div>
      </div>

      {/* main result card */}
      <Card className="mt-6 overflow-hidden">
        <div className="grid gap-0 lg:grid-cols-[1fr_1.1fr]">
          {/* image + attention */}
          <div className="relative">
            {showAttention ? (
              <AttentionOverlay image={latestScan.imageDataUrl} points={prediction.attention} className="h-72 w-full rounded-none border-0 sm:h-full sm:min-h-[340px]" />
            ) : (
              <img src={latestScan.imageDataUrl} alt="Scanned crop leaf" className="h-72 w-full object-cover sm:h-full sm:min-h-[340px]" />
            )}
            <button
              onClick={() => setShowAttention((v) => !v)}
              className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-navy-950/75 px-3 py-1.5 text-xs font-bold text-white backdrop-blur transition hover:bg-navy-950"
            >
              {showAttention ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showAttention ? t('result.hideAttention') : t('result.showAttention')}
            </button>
          </div>

          {/* verdict */}
          <div className="p-6 sm:p-8">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-forest-500">{t('result.possibleCondition')}</p>
            <h2 className="mt-1 font-display text-4xl font-extrabold tracking-tight text-navy-950">{prediction.condition}</h2>
            <p className="mt-2 text-base font-semibold leading-relaxed text-brand-700">{intro}</p>

            <div className="mt-6 flex items-center gap-6">
              <Gauge value={prediction.confidence * 100} label={`${Math.round(prediction.confidence * 100)}%`} sublabel={t('result.confidence')} size={140} tone={prediction.confidence >= 0.8 ? 'brand' : 'warn'} />
              <div className="flex-1 space-y-3">
                <div className="flex items-center justify-between rounded-xl border border-forest-100 bg-cream px-3.5 py-2.5">
                  <span className="text-sm font-bold text-forest-600">{t('result.severity')}</span>
                  <Badge tone={prediction.severity === 'High' ? 'danger' : prediction.severity === 'Moderate' ? 'warn' : 'success'}>
                    {t(`sev.${prediction.severity.toLowerCase()}`)}
                  </Badge>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-forest-100 bg-cream px-3.5 py-2.5">
                  <span className="text-sm font-bold text-forest-600">{t('result.risk')}</span>
                  <Badge tone={riskTone}>{t(`risk.${prediction.risk.toLowerCase()}`)}</Badge>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-forest-100 bg-cream px-3.5 py-2.5">
                  <span className="text-sm font-bold text-forest-600">{t('result.affectedArea')}</span>
                  <span className="font-display text-base font-extrabold text-navy-950">{prediction.affectedAreaPct}%</span>
                </div>
              </div>
            </div>

            {/* alternatives */}
            <div className="mt-6">
              <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-forest-500">{t('result.alternatives')}</p>
              <HBarList
                items={[
                  { label: prediction.condition, value: prediction.confidence * 100, note: t('result.possibleCondition') },
                  ...prediction.alternatives.map((a) => ({ label: a.condition, value: a.confidence })),
                ]}
                toneFor={(v) => (v >= 70 ? 'brand' : 'ai')}
              />
            </div>

            {prediction.confidence < 0.6 && (
              <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-sun-200 bg-sun-50 p-3.5 text-sm font-semibold text-sun-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                {t('result.lowConfidence')}
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* UNDERSTAND THIS RESULT */}
      <div className="mt-6 flex justify-center">
        <Button
          size="xl"
          onClick={() => attentionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          className="w-full max-w-2xl !bg-navy-950 hover:!bg-navy-900"
        >
          {t('result.understand')}
          <ArrowRight className="h-5 w-5" />
        </Button>
      </div>

      {/* explainability */}
      <div ref={attentionRef} className="mt-10 scroll-mt-24">
        <SectionHeader title={t('result.attentionTitle')} sub={t('result.attentionNote')} />
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="overflow-hidden">
            <AttentionOverlay image={latestScan.imageDataUrl} points={prediction.attention} className="h-72 sm:h-80" />
            <div className="flex items-center gap-2 border-t border-forest-50 px-4 py-3 text-xs font-semibold text-forest-500">
              <Info className="h-3.5 w-3.5 text-ai-500" />
              {t('result.attentionNote')}
            </div>
          </Card>

          <Card className="p-6">
            <p className="flex items-center gap-2 font-display text-lg font-extrabold text-navy-950">
              <ShieldAlert className="h-5 w-5 text-brand-600" />
              {t('result.whyTitle')}
            </p>
            <ul className="mt-4 space-y-2.5">
              {prediction.evidence.map((ref, i) => (
                <li key={i} className="flex items-start gap-2.5 rounded-xl border border-forest-100 bg-cream px-3.5 py-2.5 text-sm font-semibold text-navy-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                  {renderRef(ref, t)}
                </li>
              ))}
            </ul>

            <p className="mt-5 flex items-start gap-2 rounded-2xl border border-ai-100 bg-ai-50 p-3.5 text-sm font-semibold leading-relaxed text-ai-900">
              <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-ai-500" />
              {t('result.farmContext')}
            </p>

            {prediction.farmContextFactors.length > 0 && (
              <ul className="mt-3 space-y-2">
                {prediction.farmContextFactors.map((ref, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm font-semibold text-forest-600">
                    <span className="h-1.5 w-1.5 rounded-full bg-ai-400" />
                    {renderRef(ref, t)}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-4 flex gap-2">
              <Button variant="outline" size="sm" onClick={() => navigate('copilot')}>
                <MessageSquareText className="h-4 w-4" />
                {t('result.askCopilot')}
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* disease info sections */}
      <div ref={actionRef} className="mt-10 scroll-mt-24">
        <SectionHeader title={t('info.weFound')} sub={t('info.aiNote')} />
        <div className="grid gap-4 md:grid-cols-2">
          <InfoCard title={t('info.weFound')} items={prediction.guidance.weFound} tone="brand" />
          <InfoCard title={t('info.whyHappening')} items={prediction.guidance.whyHappening} tone="ai" />
          <InfoCard title={t('info.whatToDo')} items={prediction.guidance.whatToDo} tone="success" />
          <InfoCard title={t('info.whatToMonitor')} items={prediction.guidance.whatToMonitor} tone="navy" />
        </div>
        {prediction.guidance.consultExpert && (
          <p className="mt-4 flex items-start gap-2 rounded-2xl border border-sun-200 bg-sun-50 p-4 text-sm font-semibold text-sun-800">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            {t('info.consultExpert')}
          </p>
        )}
      </div>

      {/* 7-day risk */}
      {forecast && (
        <Card className="mt-10 p-6">
          <SectionHeader
            title={t('result.riskMini')}
            sub={t('fc.note')}
            action={<Badge tone={forecast.trend === 'increasing' ? 'danger' : forecast.trend === 'falling' ? 'success' : 'neutral'}>{t(`info.risk${forecast.trend === 'increasing' ? 'Increasing' : forecast.trend === 'falling' ? 'Falling' : 'Stable'}`)}</Badge>}
          />
          <SevenDayBars
            days={forecast.days.map((d, i) => ({
              label: i === 0 ? t('fc.today') : i === 1 ? t('fc.tomorrow') : `${t('fc.day')} ${i + 1}`,
              value: d.riskPct,
              sub: `${d.humidityPct}%`,
            }))}
            colorFor={(v) => (v >= 55 ? 'bg-gradient-to-t from-ember-500 to-ember-300' : v >= 30 ? 'bg-gradient-to-t from-sun-400 to-sun-300' : 'bg-gradient-to-t from-brand-500 to-brand-300')}
            highlight={4}
          />
          <p className="mt-4 flex items-start gap-2 rounded-xl border border-forest-100 bg-cream p-3 text-sm font-semibold text-forest-700">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-ai-500" />
            {t(`info.risk${forecast.trend === 'increasing' ? 'Increasing' : forecast.trend === 'falling' ? 'Falling' : 'Stable'}`)}
          </p>
        </Card>
      )}

      {/* estimate note */}
      <p className="mt-6 text-center text-xs font-semibold text-forest-400">{t('result.estimateNote')} · {t('app.disclaimer')}</p>

      {/* actions */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button size="lg" onClick={() => navigate('scan')}>
          <ScanLine className="h-4 w-4" />
          {t('result.newScan')}
        </Button>
        <Button size="lg" variant="outline" onClick={() => navigate('dashboard')}>
          {t('result.backFarm')}
        </Button>
        <Button size="lg" variant="secondary" onClick={() => navigate('copilot')}>
          <MessageSquareText className="h-4 w-4" />
          {t('result.askCopilot')}
        </Button>
      </div>
    </div>
  )
}

function InfoCard({ title, items, tone }: { title: string; items: TextRef[]; tone: 'brand' | 'ai' | 'success' | 'navy' }) {
  const { t } = useI18n()
  const tones = {
    brand: 'from-brand-500 to-brand-600',
    ai: 'from-ai-500 to-ai-600',
    success: 'from-emerald-500 to-brand-600',
    navy: 'from-navy-500 to-navy-700',
  }
  return (
    <Card className="p-5">
      <span className={cn('mb-3 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white', tones[tone])}>
        <Info className="h-3 w-3" />
        {title}
      </span>
      <ul className="space-y-2">
        {items.map((ref, i) => (
          <li key={i} className="flex items-start gap-2 text-sm font-semibold leading-relaxed text-navy-900">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-400" />
            {renderRef(ref, t)}
          </li>
        ))}
      </ul>
    </Card>
  )
}
