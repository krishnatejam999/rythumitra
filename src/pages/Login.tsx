import { useState } from 'react'
import { ArrowRight, Check, Globe, KeyRound, Leaf, Lock, ScanLine, Sprout, User } from 'lucide-react'
import { LANGUAGES, useI18n } from '../i18n'
import { useApp } from '../store/AppStore'
import { ApiError } from '../services/api'
import { LogoMark, Wordmark } from '../components/Logo'
import { Button } from '../components/ui'
import { cn } from '../lib/cn'

type Mode = 'signin' | 'signup'

export function Login() {
  const { t, lang, setLang } = useI18n()
  const { signin, signup, user, navigate, toast } = useApp()
  const [mode, setMode] = useState<Mode>('signin')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [langOpen, setLangOpen] = useState(false)

  const submit = async () => {
    if (busy) return
    const cleanName = name.trim()
    const cleanPhone = phone.trim().replace(/\D/g, '').slice(-10)
    if (mode === 'signup' && !cleanName) {
      setError(t('login.errInput'))
      return
    }
    if (cleanPhone.length < 10 || password.length < 4) {
      setError(t('login.errInput'))
      return
    }
    if (mode === 'signup' && password !== confirm) {
      setError(t('login.errPw'))
      return
    }
    setError(null)
    setBusy(true)
    try {
      const dest =
        mode === 'signin' ? await signin(cleanPhone, password) : await signup(cleanName, cleanPhone, password)
      toast(t('login.done', { name: mode === 'signin' ? phone : cleanName }), 'success')
      navigate(dest ?? 'dashboard')
    } catch (e) {
      setBusy(false)
      if (e instanceof ApiError) {
        if (e.status === 'network') setError(t('login.errNetwork'))
        else if (e.status === '409') setError(t('login.errExists'))
        else if (e.status === '401') setError(t('login.errAuth'))
        else setError(t('login.errServer'))
      } else {
        setError(t('login.errServer'))
      }
    }
  }

  const inputCls =
    'h-12 w-full rounded-xl border border-forest-200 bg-cream pl-10 pr-4 text-sm font-semibold text-navy-950 outline-none transition placeholder:text-forest-300 focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-100'

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-navy-950 px-4 py-10">
      {/* backdrop */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-brand-600/25 blur-[110px]" />
        <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-ai-500/15 blur-[120px]" />
        <div className="absolute left-0 bottom-1/4 h-72 w-72 rounded-full bg-emerald-400/10 blur-[100px]" />
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.4) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />
      </div>

      <div className="relative w-full max-w-md animate-fadeUp">
        {/* language selector */}
        <div className="relative mb-5 flex justify-end">
          <button
            onClick={() => setLangOpen((v) => !v)}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-bold text-white/90 backdrop-blur transition hover:bg-white/10"
            aria-haspopup="listbox"
            aria-expanded={langOpen}
          >
            <Globe className="h-4 w-4 text-ai-300" />
            {LANGUAGES.find((l) => l.code === lang)?.native}
          </button>
          {langOpen && (
            <div className="absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-2xl border border-forest-100 bg-white p-2 shadow-2xl animate-fadeUp" role="listbox">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  role="option"
                  aria-selected={l.code === lang}
                  onClick={() => {
                    setLang(l.code)
                    setLangOpen(false)
                  }}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition',
                    l.code === lang ? 'bg-brand-50 font-bold text-brand-800' : 'text-navy-900 hover:bg-forest-50',
                  )}
                >
                  <span>{l.flag}</span>
                  <span className="flex-1">
                    <span className="block font-semibold">{l.native}</span>
                    <span className="block text-[10px] text-forest-500">{l.english}</span>
                  </span>
                  {l.code === lang && <Check className="h-4 w-4 text-brand-600" />}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="overflow-hidden rounded-3xl border border-white/15 bg-white shadow-2xl">
          {/* header */}
          <div className="bg-gradient-to-br from-brand-500 to-brand-700 px-7 py-7 text-center">
            <div className="flex items-center justify-center gap-2.5">
              <LogoMark className="h-12 w-12" />
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-white">{t('login.title')}</h1>
            <p className="mt-1.5 text-sm font-medium text-brand-100">{t('login.sub')}</p>

            {/* mode tabs */}
            {!user && (
              <div className="mx-auto mt-5 flex max-w-xs rounded-2xl bg-white/15 p-1">
                <button
                  onClick={() => {
                    setMode('signin')
                    setError(null)
                  }}
                  className={cn(
                    'flex-1 rounded-xl px-3 py-2 text-sm font-extrabold transition',
                    mode === 'signin' ? 'bg-white text-brand-700 shadow' : 'text-white/80 hover:text-white',
                  )}
                >
                  {t('login.signIn')}
                </button>
                <button
                  onClick={() => {
                    setMode('signup')
                    setError(null)
                  }}
                  className={cn(
                    'flex-1 rounded-xl px-3 py-2 text-sm font-extrabold transition',
                    mode === 'signup' ? 'bg-white text-brand-700 shadow' : 'text-white/80 hover:text-white',
                  )}
                >
                  {t('login.signUp')}
                </button>
              </div>
            )}
          </div>

          {/* form */}
          <div className="px-7 py-7">
            {user ? (
              <div className="text-center">
                <p className="text-sm font-semibold text-forest-600">
                  {t('user.greeting', { name: user.name })} 👋
                </p>
                <Button size="lg" className="mt-5 w-full" onClick={() => navigate('dashboard')}>
                  {t('nav.enterApp')} <ArrowRight className="h-4 w-4" />
                </Button>
                <button onClick={() => navigate('landing')} className="mx-auto mt-4 block text-xs font-bold text-forest-400 hover:text-brand-600">
                  {t('common.back')}
                </button>
              </div>
            ) : (
              <>
                {mode === 'signup' && (
                  <label className="block">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-forest-500">{t('login.name')}</span>
                    <div className="relative mt-1.5">
                      <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-forest-400" />
                      <input
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value)
                          setError(null)
                        }}
                        placeholder="Ramu"
                        className={inputCls}
                      />
                    </div>
                  </label>
                )}

                <label className={cn('block', mode === 'signup' && 'mt-4')}>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-forest-500">{t('login.phone')}</span>
                  <div className="relative mt-1.5">
                    <Leaf className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-forest-400" />
                    <input
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value.replace(/[^\d+ ]/g, ''))
                        setError(null)
                      }}
                      inputMode="tel"
                      placeholder="+91 98765 43210"
                      className={inputCls}
                    />
                  </div>
                </label>

                <label className="mt-4 block">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-forest-500">{t('login.password')}</span>
                  <div className="relative mt-1.5">
                    <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-forest-400" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value)
                        setError(null)
                      }}
                      placeholder={t('login.pwHint')}
                      className={inputCls}
                    />
                  </div>
                </label>

                {mode === 'signup' && (
                  <label className="mt-4 block">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-forest-500">{t('login.confirm')}</span>
                    <div className="relative mt-1.5">
                      <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-forest-400" />
                      <input
                        type="password"
                        value={confirm}
                        onChange={(e) => {
                          setConfirm(e.target.value)
                          setError(null)
                        }}
                        className={inputCls}
                      />
                    </div>
                  </label>
                )}

                {error && <p className="mt-3 text-sm font-bold text-ember-600">{error}</p>}

                <Button size="xl" className="mt-6 w-full" onClick={() => void submit()} disabled={busy}>
                  <Sprout className="h-5 w-5" />
                  {busy ? t('login.working') : mode === 'signin' ? t('login.signInCta') : t('login.signUpCta')}
                </Button>

                <button
                  onClick={() => {
                    setMode(mode === 'signin' ? 'signup' : 'signin')
                    setError(null)
                  }}
                  className="mx-auto mt-4 block text-xs font-bold text-brand-600 transition hover:text-brand-700"
                >
                  {mode === 'signin' ? t('login.switchUp') : t('login.switchIn')}
                </button>

                <div className="mt-5 rounded-2xl bg-ai-50 px-4 py-3">
                  <p className="text-[11px] font-semibold leading-relaxed text-ai-900">
                    <span className="font-extrabold text-ai-600">🔐 {t('login.security')}</span>
                    <br />
                    {t('login.secureNote')}
                  </p>
                </div>
              </>
            )}

            <button
              onClick={() => navigate('landing')}
              className="mx-auto mt-5 flex items-center gap-1.5 text-xs font-bold text-forest-400 transition hover:text-brand-600"
            >
              <ScanLine className="h-3.5 w-3.5" /> {t('common.back')}
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-[11px] font-semibold text-white/40">{t('app.disclaimer')}</p>
        <div className="mt-2 flex items-center justify-center gap-2 text-white/35">
          <Wordmark dark />
        </div>
      </div>
    </div>
  )
}
