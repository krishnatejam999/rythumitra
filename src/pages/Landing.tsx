import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  ChevronRight,
  Cpu,
  Globe2,
  Languages,
  Leaf,
  LineChart,
  Map as MapIcon,
  MessageSquareText,
  PlayCircle,
  Radio,
  Satellite,
  ScanLine,
  ShieldCheck,
  Sprout,
  Store,
  CloudRain,
} from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n, LANGUAGES } from '../i18n'
import { LogoMark, Wordmark } from '../components/Logo'
import { ScanVisual } from '../components/ScanVisual'
import { Button } from '../components/ui'
import { makeSampleLeaf } from '../engine/imageAnalysis'
import { cn } from '../lib/cn'
import type { RouteName } from '../store/AppStore'

export function Landing() {
  const { navigate } = useApp()
  const { t } = useI18n()
  const [sampleUrl, setSampleUrl] = useState<string | null>(null)
  const featuresRef = useRef<HTMLDivElement>(null)

  // app pages require a logged-in farmer; App gates them and shows Login,
  // then resumes this destination after sign-in
  const go = (r: RouteName) => navigate(r)

  useEffect(() => {
    const c = makeSampleLeaf()
    setSampleUrl(c.toDataURL('image/jpeg', 0.85))
  }, [])

  const journey = useMemo(() => [1, 2, 3, 4, 5, 6, 7].map((n) => t(`landing.journey.${n}`)), [t])

  return (
    <div className="min-h-screen bg-cream">
      {/* ================= HERO ================= */}
      <section className="relative overflow-hidden bg-navy-950">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-brand-600/25 blur-[110px]" />
          <div className="absolute right-0 top-1/3 h-96 w-96 rounded-full bg-ai-500/15 blur-[120px]" />
          <div className="absolute bottom-0 left-0 h-72 w-72 rounded-full bg-emerald-400/10 blur-[100px]" />
          <div
            className="absolute inset-0 opacity-[0.05]"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)',
              backgroundSize: '44px 44px',
            }}
          />
        </div>

        {/* nav */}
        <div className="relative mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <LogoMark className="h-9 w-9" />
            <Wordmark dark />
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => go('dashboard')}
              className="rounded-xl px-3.5 py-2 text-sm font-bold text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              {t('nav.enterApp')}
            </button>
            <button
              onClick={() => go('scan')}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 px-4 py-2 text-sm font-extrabold text-white shadow-lg shadow-brand-500/30 transition hover:brightness-110"
            >
              {t('cta.scanYourCrop')}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* hero body */}
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-20 pt-10 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:pt-16">
          <div className="animate-fadeUp">
            <span className="inline-flex items-center gap-2 rounded-full border border-ai-400/30 bg-ai-400/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-ai-300">
              <BrainCircuit className="h-3.5 w-3.5" />
              {t('landing.eyebrow')}
            </span>
            <h1 className="mt-5 font-display text-5xl font-extrabold leading-[1.02] tracking-tight text-white sm:text-6xl lg:text-7xl">
              RYTHU
              <span className="bg-gradient-to-r from-brand-300 via-emerald-300 to-ai-300 bg-clip-text text-transparent">MITRA</span>
            </h1>
            <p className="mt-4 font-display text-xl font-bold text-brand-100 sm:text-2xl">{t('app.tagline')}</p>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">{t('app.sub')}</p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button size="xl" onClick={() => go('scan')} className="!rounded-2xl">
                <ScanLine className="h-5 w-5" />
                {t('cta.scanYourCrop')}
              </Button>
              <Button
                size="xl"
                variant="outline"
                className="!border-white/25 !bg-white/5 !text-white hover:!bg-white/10"
                onClick={() => featuresRef.current?.scrollIntoView({ behavior: 'smooth' })}
              >
                {t('cta.explore')}
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap gap-2">
              {[
                { icon: <Sprout className="h-4 w-4" />, label: t('landing.stats.1') },
                { icon: <Languages className="h-4 w-4" />, label: t('landing.stats.2') },
                { icon: <PlayCircle className="h-4 w-4" />, label: t('landing.stats.3') },
              ].map((s, i) => (
                <span key={i} className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-white/85">
                  <span className="text-brand-300">{s.icon}</span>
                  {s.label}
                </span>
              ))}
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-ai-300/80">{t('landing.heroNote')}</p>
          </div>

          {/* hero visual */}
          <div className="relative animate-fadeUp" style={{ animationDelay: '0.15s' }}>
            <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-brand-500/25 to-ai-500/20 blur-2xl" />
            <div className="relative rounded-3xl border border-white/15 bg-white/5 p-3 shadow-2xl backdrop-blur">
              <ScanVisual
                image={sampleUrl ?? undefined}
                label={t('scan.analyzing')}
                heightClass="h-72 sm:h-80"
              />
              {/* floating result chip */}
              <div className="absolute -left-3 top-8 rounded-2xl border border-white/15 bg-navy-950/90 px-3.5 py-2.5 shadow-xl backdrop-blur animate-float">
                <p className="text-[10px] font-bold uppercase tracking-wider text-ai-300">AI Crop Analysis</p>
                <p className="font-display text-lg font-extrabold text-white">Early Blight</p>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="h-1.5 w-14 overflow-hidden rounded-full bg-white/15">
                    <span className="block h-full w-[91%] rounded-full bg-gradient-to-r from-ai-400 to-ai-500" />
                  </span>
                  <span className="text-xs font-bold text-ai-300">91%</span>
                </div>
              </div>
              {/* language chip */}
              <div className="absolute -right-3 bottom-16 rounded-2xl border border-white/15 bg-navy-950/90 px-3.5 py-2.5 shadow-xl backdrop-blur animate-float-slow">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-brand-300">
                  <Globe2 className="h-3 w-3" /> {t('landing.stats.2')}
                </p>
                <p className="mt-1 text-sm font-bold text-white">తెలుగు · हिन्दी · தமிழ் · ಕನ್ನಡ · मराठी · বাংলা</p>
              </div>
              {/* twin chip */}
              <div className="absolute -bottom-4 left-8 flex items-center gap-2 rounded-2xl border border-white/15 bg-navy-950/90 px-3.5 py-2 shadow-xl backdrop-blur animate-float" style={{ animationDelay: '1.2s' }}>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-500/20 text-brand-300">
                  <MapIcon className="h-4 w-4" />
                </span>
                <span className="text-xs font-bold text-white">
                  Digital Farm Twin
                  <span className="block text-[10px] font-semibold text-sun-300">Zone B — needs attention</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= JOURNEY (judge story) ================= */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-brand-600">{t('landing.journey.sub')}</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-navy-950 sm:text-4xl">{t('landing.journey.title')}</h2>
        </div>
        <div className="mx-auto mt-12 max-w-3xl">
          {journey.map((step, i) => (
            <div key={i} className="relative flex gap-5 pb-8 last:pb-0">
              {i < journey.length - 1 && <span className="absolute left-[21px] top-12 h-full w-0.5 bg-gradient-to-b from-brand-200 to-brand-100" />}
              <span
                className={cn(
                  'z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border font-display text-base font-extrabold shadow-md',
                  i === journey.length - 1
                    ? 'border-brand-400 bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-brand-500/30'
                    : 'border-brand-200 bg-white text-brand-700',
                )}
              >
                {i + 1}
              </span>
              <div className="rounded-2xl border border-forest-100 bg-white px-5 py-4 shadow-card">
                <p className="text-sm font-semibold leading-relaxed text-navy-900 sm:text-base">{step}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ================= FEATURES ================= */}
      <section ref={featuresRef} className="border-y border-forest-100 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-navy-950 sm:text-4xl">{t('landing.features.title')}</h2>
            <p className="mt-3 text-forest-600">{t('landing.features.sub')}</p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: ScanLine, title: 'landing.f1.title', desc: 'landing.f1.desc', tone: 'from-brand-400 to-brand-600', route: 'scan' as const },
              { icon: Languages, title: 'landing.f2.title', desc: 'landing.f2.desc', tone: 'from-ai-400 to-ai-600', route: 'copilot' as const },
              { icon: LineChart, title: 'landing.f3.title', desc: 'landing.f3.desc', tone: 'from-sun-400 to-sun-600', route: 'forecast' as const },
              { icon: MapIcon, title: 'landing.f4.title', desc: 'landing.f4.desc', tone: 'from-navy-400 to-navy-600', route: 'twin' as const },
              { icon: BookOpen, title: 'landing.f5.title', desc: 'landing.f5.desc', tone: 'from-ember-400 to-ember-600', route: 'care' as const },
              { icon: Store, title: 'landing.f6.title', desc: 'landing.f6.desc', tone: 'from-brand-400 to-brand-600', route: 'schemes' as const },
            ].map((f, i) => (
              <div
                key={i}
                className="group rounded-2xl border border-forest-100 bg-cream p-6 transition-all duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-card"
              >
                <span className={cn('inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg', f.tone)}>
                  <f.icon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-navy-950">{t(f.title)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-forest-600">{t(f.desc)}</p>
                <button
                  onClick={() => go(f.route)}
                  className="mt-4 flex items-center gap-1 text-sm font-bold text-brand-600 opacity-0 transition-opacity group-hover:opacity-100"
                >
                  {t('common.viewAll')} <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= DATA FUSION ================= */}
      <section className="bg-navy-950 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-ai-300">{t('landing.fusion.sub')}</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{t('landing.fusion.title')}</h2>
          </div>

          <div className="mt-12 flex flex-col items-center gap-4">
            <div className="flex flex-wrap items-center justify-center gap-3">
              {[
                { icon: Sprout, label: 'landing.fusion.farm', live: true },
                { icon: CloudRain, label: 'landing.fusion.weather', live: true },
                { icon: ScanLine, label: 'landing.fusion.image', live: true },
                { icon: Radio, label: 'landing.fusion.iot', live: false },
                { icon: Satellite, label: 'landing.fusion.satellite', live: false },
              ].map((s, i) => (
                <span
                  key={i}
                  className={cn(
                    'flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-bold backdrop-blur transition hover:-translate-y-0.5',
                    s.live ? 'border-white/20 bg-white/10 text-white' : 'border-white/10 bg-white/5 text-white/55',
                  )}
                >
                  <s.icon className={cn('h-4 w-4', s.live ? 'text-brand-300' : 'text-white/35')} />
                  {t(s.label)}
                  {!s.live && (
                    <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-ai-300">
                      {t('landing.fusion.future')}
                    </span>
                  )}
                </span>
              ))}
            </div>

            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-ai-400/40 bg-ai-400/10 text-ai-300">
              <ArrowRight className="h-5 w-5 rotate-90" />
            </span>

            <div className="flex items-center gap-3 rounded-2xl border border-ai-400/30 bg-gradient-to-r from-ai-500/15 to-brand-500/15 px-6 py-4">
              <Cpu className="h-6 w-6 text-ai-300" />
              <span className="font-display text-lg font-extrabold tracking-wide text-white">{t('landing.fusion.engine')}</span>
            </div>

            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-ai-400/40 bg-ai-400/10 text-ai-300">
              <ArrowRight className="h-5 w-5 rotate-90" />
            </span>

            <div className="rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 px-8 py-4 shadow-xl shadow-brand-500/25">
              <span className="font-display text-lg font-extrabold tracking-wide text-white">{t('landing.fusion.intelligence')}</span>
            </div>
          </div>

          {/* architecture teaser */}
          <div className="mx-auto mt-14 max-w-2xl rounded-3xl border border-white/10 bg-white/5 p-6 text-center backdrop-blur">
            <h3 className="font-display text-xl font-bold text-white">{t('landing.arch.title')}</h3>
            <p className="mt-1 text-sm text-white/60">{t('landing.tech.sub')}</p>
            <Button variant="outline" className="mt-4 !border-white/25 !bg-white/5 !text-white hover:!bg-white/10" onClick={() => navigate('architecture')}>
              {t('nav.architecture')} <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* ================= FUTURE MODULES ================= */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-brand-600">{t('landing.future.title')}</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-navy-950 sm:text-4xl">{t('landing.fusion.future')}</h2>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2">
          <div className="group relative overflow-hidden rounded-3xl border border-dashed border-brand-300 bg-gradient-to-br from-brand-50 to-emerald-50 p-8 transition hover:border-brand-400">
            <span className="absolute right-5 top-5 rounded-full bg-brand-100 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-brand-700">
              {t('landing.fusion.future')}
            </span>
            <Leaf className="h-10 w-10 text-brand-600" />
            <h3 className="mt-4 font-display text-xl font-bold text-navy-950">{t('landing.carbon.title')}</h3>
            <p className="mt-2 text-sm leading-relaxed text-forest-700">{t('landing.carbon.desc')}</p>
          </div>
          <div className="group relative overflow-hidden rounded-3xl border border-dashed border-ai-300 bg-gradient-to-br from-ai-50 to-sky-50 p-8 transition hover:border-ai-400">
            <span className="absolute right-5 top-5 rounded-full bg-ai-100 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-ai-700">
              {t('landing.fusion.future')}
            </span>
            <Store className="h-10 w-10 text-ai-600" />
            <h3 className="mt-4 font-display text-xl font-bold text-navy-950">{t('landing.market.title')}</h3>
            <p className="mt-2 text-sm leading-relaxed text-forest-700">{t('landing.market.desc')}</p>
          </div>
        </div>
      </section>

      {/* ================= TRUST ================= */}
      <section className="border-t border-forest-100 bg-white py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-brand-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              {t('landing.trust.title')}
            </span>
            <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-navy-950 sm:text-3xl">{t('landing.trust.title')}</h2>
            <p className="mt-3 max-w-lg leading-relaxed text-forest-600">{t('landing.trust.body')}</p>
            <ul className="mt-5 space-y-2.5">
              {['landing.trust.p1', 'landing.trust.p2', 'landing.trust.p3'].map((k, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm font-semibold text-navy-900">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                    <Leaf className="h-3 w-3" />
                  </span>
                  {t(k)}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl border border-forest-100 bg-cream p-6">
            <p className="text-xs font-extrabold uppercase tracking-wider text-brand-600">{t('result.badge')}</p>
            <div className="mt-3 space-y-3">
              {[
                { icon: MessageSquareText, txt: 'Every prediction shows confidence and alternatives — never a fake 100%.' },
                { icon: ShieldCheck, txt: 'No chemical dosage instructions. We always point farmers to experts.' },
                { icon: Cpu, txt: 'The demo inference engine is replaceable by a real ML model via one API.' },
              ].map((r, i) => (
                <div key={i} className="flex items-center gap-3 rounded-2xl border border-forest-100 bg-white p-3.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-ai-300">
                    <r.icon className="h-4.5 w-4.5" />
                  </span>
                  <p className="text-sm font-semibold text-navy-900">{r.txt}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================= FINAL CTA ================= */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-800 to-navy-950 py-20">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-20 top-0 h-72 w-72 rounded-full bg-ai-500/20 blur-[100px]" />
          <div className="absolute bottom-0 right-0 h-72 w-72 rounded-full bg-brand-400/20 blur-[100px]" />
        </div>
        <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{t('landing.cta.band.title')}</h2>
          <p className="mx-auto mt-3 max-w-xl text-brand-100/85">{t('landing.cta.band.sub')}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button size="xl" variant="secondary" className="!bg-white !text-brand-800 hover:!bg-brand-50" onClick={() => go('scan')}>
              <ScanLine className="h-5 w-5" />
              {t('cta.scanYourCrop')}
            </Button>
            <Button size="xl" className="!from-ai-400 !to-ai-600" onClick={() => navigate('login')}>
              <ArrowRight className="h-5 w-5" />
              {t('cta.explore')}
            </Button>
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
            {LANGUAGES.map((l) => (
              <span key={l.code} className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-bold text-white/80">
                {l.native}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ================= FOOTER ================= */}
      <footer className="bg-navy-950 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-4 text-center sm:px-6">
          <div className="flex items-center gap-2.5">
            <LogoMark className="h-8 w-8" />
            <Wordmark dark />
          </div>
          <p className="max-w-xl text-sm text-white/50">{t('landing.footer')}</p>
          <p className="text-xs text-white/30">{t('app.disclaimer')}</p>
        </div>
      </footer>
    </div>
  )
}
