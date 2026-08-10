import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Camera,
  CheckCircle2,
  Clock,
  Images,
  Loader2,
  RefreshCw,
  ScanLine,
  UploadCloud,
  X,
} from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n } from '../i18n'
import { Button, Card, SectionHeader } from '../components/ui'
import { ScanVisual } from '../components/ScanVisual'
import { ImageLoadError, loadImageFile } from '../engine/imageAnalysis'
import { SAMPLES, renderSample } from '../engine/samples'
import { api } from '../services/api'
import { cn } from '../lib/cn'

const STEPS = ['scan.step1', 'scan.step2', 'scan.step3', 'scan.step4', 'scan.step5', 'scan.step6']

export function Scanner() {
  const { t } = useI18n()
  const { farm, navigate, startScan, completeScan, failScan, toast, sampleScanRequested, clearSampleScan, scans } = useApp()

  const [image, setImage] = useState<string | null>(null)
  const [sampleId, setSampleId] = useState<string | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [stepIdx, setStepIdx] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const camRef = useRef<HTMLInputElement>(null)
  const runningRef = useRef(false)

  // pre-render realistic sample photos once
  const sampleUrls = useMemo(() => {
    const map: Record<string, string> = {}
    for (const s of SAMPLES) map[s.id] = renderSample(s).toDataURL('image/jpeg', 0.85)
    return map
  }, [])

  const reset = useCallback(() => {
    setImage(null)
    setSampleId(null)
    setAnalyzing(false)
    setStepIdx(0)
    setError(null)
  }, [])

  const handleFile = useCallback(
    async (file: File) => {
      if (analyzing) return
      setError(null)
      try {
        const loaded = await loadImageFile(file)
        if (file.size > 8 * 1024 * 1024) toast(t('scan.tooLarge'), 'warn')
        setImage(loaded.dataUrl)
        setSampleId(null)
      } catch (e) {
        if (e instanceof ImageLoadError) {
          setError(e.code === 'tooLarge' ? t('scan.tooLarge') : e.code === 'unsupported' ? t('scan.unsupported') : t('scan.invalid'))
        } else {
          setError(t('scan.invalid'))
        }
      }
    },
    [analyzing, t, toast],
  )

  const useSample = useCallback(
    (id?: string) => {
      const spec = SAMPLES.find((s) => s.id === id) ?? SAMPLES[0]
      setSampleId(spec.id)
      setImage(sampleUrls[spec.id])
      setError(null)
    },
    [sampleUrls],
  )

  const runScan = useCallback(
    async (dataUrl: string) => {
      if (runningRef.current) return
      runningRef.current = true
      setAnalyzing(true)
      setError(null)
      const scan = startScan(dataUrl, farm.id)

      // animated analysis pipeline
      for (let i = 0; i < STEPS.length; i++) {
        await new Promise((r) => setTimeout(r, 620))
        setStepIdx(i + 1)
      }
      try {
        const { prediction } = await api.scanImage({ imageDataUrl: dataUrl, farm })
        completeScan(scan.id, prediction)
        navigate('result')
      } catch {
        failScan(scan.id, 'inference-failed')
        setAnalyzing(false)
        toast(t('scan.analysisError'), 'warn')
      } finally {
        runningRef.current = false
      }
    },
    [farm, navigate, startScan, completeScan, failScan, toast, t],
  )

  // expo demo auto-scan
  useEffect(() => {
    if (sampleScanRequested) {
      clearSampleScan()
      const url = sampleUrls['tomato-blight'] ?? sampleUrls[Object.keys(sampleUrls)[0]]
      if (url) setImage(url)
      setSampleId('tomato-blight')
      setError(null)
      const timer = setTimeout(() => void runScan(url), 900)
      return () => clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sampleScanRequested, sampleUrls])

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragActive(false)
      const file = e.dataTransfer.files?.[0]
      if (file) void handleFile(file)
    },
    [handleFile],
  )

  const completedScans = scans.filter((s) => s.status === 'complete')

  return (
    <div className="animate-fadeUp">
      <SectionHeader
        title={
          <span className="flex items-center gap-2">
            <ScanLine className="h-6 w-6 text-brand-600" />
            {t('scan.title')}
          </span>
        }
        sub={`${farm.emoji} ${farm.crop} · ${farm.name} — ${t('scan.sub')}`}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* left: capture */}
        <Card className="p-6">
          <p className="mb-4 flex items-start gap-2 rounded-2xl bg-ai-50 p-3.5 text-sm font-semibold text-ai-900">
            <Camera className="mt-0.5 h-4 w-4 shrink-0 text-ai-500" />
            {t('scan.hint')}
          </p>

          {!image ? (
            <>
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragActive(true)
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={onDrop}
                onClick={() => fileRef.current?.click()}
                className={cn(
                  'flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed px-6 py-12 text-center transition-all',
                  dragActive ? 'border-brand-400 bg-brand-50 scale-[1.01]' : 'border-forest-200 bg-cream hover:border-brand-300 hover:bg-brand-50/50',
                )}
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-lg shadow-brand-500/30">
                  <UploadCloud className="h-8 w-8" />
                </span>
                <p className="mt-4 font-display text-lg font-extrabold text-navy-950">{t('scan.upload')}</p>
                <p className="mt-1 text-sm text-forest-500">{t('scan.drag')}</p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  <Button
                    variant="outline"
                    onClick={(e) => {
                      e.stopPropagation()
                      camRef.current?.click()
                    }}
                  >
                    <Camera className="h-4 w-4" />
                    {t('scan.camera')}
                  </Button>
                </div>
                <p className="mt-3 text-[11px] font-semibold text-forest-400">JPG · PNG · WEBP — {t('result.badge')}</p>
              </div>

              {/* realistic sample gallery */}
              <div className="mt-5">
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-forest-500">
                  <Images className="h-3.5 w-3.5" /> {t('scan.gallery')}
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {SAMPLES.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => useSample(s.id)}
                      className="group relative overflow-hidden rounded-2xl border border-forest-100 bg-white text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md"
                    >
                      <span className="block aspect-[4/3] w-full overflow-hidden bg-forest-100">
                        <img src={sampleUrls[s.id]} alt={s.condition} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
                      </span>
                      <span className="block px-2.5 py-2">
                        <span className="block truncate text-xs font-extrabold text-navy-950">{s.condition}</span>
                        <span className="block truncate text-[10px] font-semibold text-forest-500">{s.blurb}</span>
                      </span>
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11px] font-semibold text-forest-400">{t('scan.sampleNote')}</p>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="relative overflow-hidden rounded-3xl border border-forest-100">
                <img src={image} alt="Selected leaf" className="h-64 w-full object-cover sm:h-72" />
                {!analyzing && (
                  <button
                    onClick={reset}
                    className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-navy-950/70 px-3 py-1.5 text-xs font-bold text-white backdrop-blur transition hover:bg-navy-950"
                  >
                    <X className="h-3.5 w-3.5" />
                    {t('scan.newPhoto')}
                  </button>
                )}
                {sampleId && !analyzing && (
                  <span className="absolute left-3 top-3 rounded-full bg-ai-500/90 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white backdrop-blur">
                    {SAMPLES.find((s) => s.id === sampleId)?.condition}
                  </span>
                )}
              </div>
              {!analyzing && (
                <>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button size="lg" className="flex-1" onClick={() => void runScan(image)}>
                      <ScanLine className="h-4 w-4" />
                      {t('scan.scanBtn')}
                    </Button>
                    <Button variant="ghost" onClick={reset}>
                      <RefreshCw className="h-4 w-4" />
                      {t('scan.sample')}
                    </Button>
                  </div>
                  {/* other samples to switch */}
                  <div className="flex gap-2 overflow-x-auto no-scrollbar">
                    {SAMPLES.filter((s) => s.id !== sampleId).map((s) => (
                      <button
                        key={s.id}
                        onClick={() => useSample(s.id)}
                        className="flex shrink-0 items-center gap-1.5 rounded-full border border-forest-200 bg-cream px-3 py-1.5 text-[11px] font-bold text-forest-700 transition hover:border-brand-300 hover:text-brand-700"
                      >
                        <img src={sampleUrls[s.id]} alt="" className="h-5 w-5 rounded-full object-cover" />
                        {s.condition}
                      </button>
                    ))}
                  </div>
                  <p className="text-center text-xs font-semibold text-forest-500">{t('scan.ready')}</p>
                </>
              )}
            </div>
          )}

          {error && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-ember-200 bg-ember-50 p-3.5 text-sm font-semibold text-ember-800">
              <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-ember-500" />
              <div className="flex-1">
                {error}
                <button onClick={reset} className="mt-1 block text-xs font-bold text-ember-600 underline">
                  {t('err.retry')}
                </button>
              </div>
            </div>
          )}

          {/* hidden inputs */}
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void handleFile(f)
              e.target.value = ''
            }}
          />
          <input
            ref={camRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void handleFile(f)
              e.target.value = ''
            }}
          />
        </Card>

        {/* right: analysis panel / preview */}
        <div className="space-y-6">
          <Card className="p-6">
            <p className="mb-4 text-xs font-extrabold uppercase tracking-wider text-forest-500">
              {t('scan.analyzing')} · {farm.crop}
            </p>

            {analyzing ? (
              <div className="space-y-5">
                <ScanVisual image={image ?? undefined} label={t('scan.analyzing')} heightClass="h-48" />
                <div className="space-y-2.5">
                  {STEPS.map((key, i) => {
                    const done = i < stepIdx
                    const active = i === stepIdx
                    return (
                      <div
                        key={key}
                        className={cn(
                          'flex items-center gap-3 rounded-xl border px-4 py-2.5 transition-all duration-300',
                          done && 'border-brand-200 bg-brand-50/70',
                          active && 'border-ai-200 bg-ai-50 shadow-sm',
                          !done && !active && 'border-forest-100 bg-cream opacity-60',
                        )}
                      >
                        {done ? (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-500 animate-tick" />
                        ) : active ? (
                          <Loader2 className="h-5 w-5 shrink-0 animate-spin text-ai-500" />
                        ) : (
                          <span className="h-5 w-5 shrink-0 rounded-full border-2 border-forest-200" />
                        )}
                        <span className={cn('text-sm font-bold', done ? 'text-brand-800' : active ? 'text-ai-900' : 'text-forest-500')}>
                          {t(key)}
                        </span>
                        {active && <span className="ml-auto text-[10px] font-extrabold text-ai-500">…</span>}
                      </div>
                    )
                  })}
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-forest-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-brand-400 to-ai-500 transition-all duration-500"
                    style={{ width: `${(stepIdx / STEPS.length) * 100}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="flex h-full min-h-[300px] flex-col items-center justify-center rounded-3xl border border-dashed border-forest-200 bg-cream p-8 text-center">
                <ScanVisual active={false} heightClass="h-40 w-full opacity-90" />
                <p className="mt-5 font-display text-lg font-extrabold text-navy-950">{t('scan.sub')}</p>
                <div className="mt-4 space-y-2 text-left">
                  {[t('scan.step1'), t('scan.step2'), t('scan.step3'), t('scan.step5')].map((s, i) => (
                    <p key={i} className="flex items-center gap-2 text-sm font-semibold text-forest-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand-400" />
                      {s}
                    </p>
                  ))}
                </div>
                <p className="mt-5 text-[11px] font-bold uppercase tracking-wider text-ai-600">{t('result.badge')}</p>
              </div>
            )}
          </Card>

          {/* recent scans strip */}
          {completedScans.length > 0 && (
            <Card className="p-5">
              <p className="mb-3 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-forest-500">
                <Clock className="h-3.5 w-3.5" /> {t('scan.history')}
              </p>
              <div className="flex gap-2.5 overflow-x-auto no-scrollbar">
                {completedScans.slice(0, 6).map((s) => (
                  <button
                    key={s.id}
                    onClick={() => navigate('result')}
                    className="group relative w-24 shrink-0 overflow-hidden rounded-xl border border-forest-100 text-left transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <span className="block aspect-square w-full overflow-hidden bg-forest-100">
                      <img src={s.thumbnail} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                    </span>
                    <span className="block truncate bg-white px-1.5 py-1 text-[10px] font-bold text-navy-950">
                      {s.result?.condition ?? '…'}
                    </span>
                    {s.result && (
                      <span className="absolute left-1 top-1 rounded-full bg-navy-950/70 px-1.5 py-0.5 text-[9px] font-extrabold text-white backdrop-blur">
                        {Math.round(s.result.confidence * 100)}%
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
