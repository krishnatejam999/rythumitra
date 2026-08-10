import { useEffect, useRef, useState } from 'react'
import { Bot, Mic, MicOff, Send, Sparkles, Volume2 } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useI18n, LANGUAGES } from '../i18n'
import { Card, SectionHeader } from '../components/ui'
import { LogoMark } from '../components/Logo'
import { createRecognizer, speak, stopSpeaking, sttSupported, ttsSupported } from '../engine/speech'
import { cn } from '../lib/cn'
import type { ChatMessage } from '../types'

export function Copilot() {
  const { t, lang } = useI18n()
  const { copilot, askCopilot, toast } = useApp()
  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)
  const [listening, setListening] = useState(false)
  const [speakingId, setSpeakingId] = useState<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const recognizerRef = useRef<ReturnType<typeof createRecognizer> | null>(null)

  const speechLang = LANGUAGES.find((l) => l.code === lang)?.speech ?? 'en-IN'

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [copilot, thinking])

  const send = async (text?: string) => {
    const q = (text ?? input).trim()
    if (!q || thinking) return
    setInput('')
    setThinking(true)
    try {
      await askCopilot(q)
    } finally {
      setThinking(false)
    }
  }

  const toggleMic = () => {
    if (listening) {
      recognizerRef.current?.stop()
      setListening(false)
      return
    }
    if (!sttSupported()) {
      toast(t('cop.speakUnavailable'), 'warn')
      return
    }
    const rec = createRecognizer(speechLang, {
      onResult: (text) => setInput(text),
      onError: () => {
        setListening(false)
        toast(t('cop.speakUnavailable'), 'warn')
      },
      onEnd: () => setListening(false),
    })
    if (!rec) {
      toast(t('cop.speakUnavailable'), 'warn')
      return
    }
    recognizerRef.current = rec
    rec.start()
    setListening(true)
  }

  const playMessage = (msg: ChatMessage) => {
    if (speakingId === msg.id) {
      stopSpeaking()
      setSpeakingId(null)
      return
    }
    stopSpeaking()
    const ok = speak(msg.text, speechLang)
    if (!ok) {
      toast(t('cop.ttsUnavailable'), 'warn')
      return
    }
    setSpeakingId(msg.id)
    window.speechSynthesis?.addEventListener?.('end', () => setSpeakingId(null), { once: true })
  }

  return (
    <div className="animate-fadeUp">
      <SectionHeader
        title={
          <span className="flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-ai-500" />
            {t('cop.title')}
          </span>
        }
        sub={t('cop.sub')}
      />

      <Card className="mx-auto flex max-w-3xl flex-col overflow-hidden">
        {/* messages */}
        <div ref={listRef} className="h-[46vh] min-h-[320px] space-y-4 overflow-y-auto bg-gradient-to-b from-cream to-white p-4 sm:p-5">
          {copilot.length === 0 && !thinking && (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <LogoMark className="h-14 w-14" />
              <p className="max-w-sm text-sm font-semibold text-forest-600">{t('cop.sub')}</p>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {['cop.suggest.1', 'cop.suggest.2', 'cop.suggest.3', 'cop.suggest.4'].map((k) => (
                  <button
                    key={k}
                    onClick={() => void send(t(k))}
                    className="rounded-full border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs font-bold text-brand-800 transition hover:bg-brand-100"
                  >
                    {t(k)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {copilot.map((msg) => (
            <div key={msg.id} className={cn('flex items-end gap-2.5', msg.role === 'user' && 'flex-row-reverse')}>
              {msg.role === 'mitra' ? (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-navy-900 shadow">
                  <Bot className="h-4 w-4 text-white" />
                </span>
              ) : (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-forest-100 text-[10px] font-extrabold text-forest-600">
                  👨‍🌾
                </span>
              )}
              <div className={cn('max-w-[82%] rounded-2xl px-4 py-3 shadow-sm', msg.role === 'mitra' ? 'rounded-bl-md bg-white border border-forest-100' : 'rounded-br-md bg-navy-900 text-white')}>
                <p className="text-sm font-semibold leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                {msg.role === 'mitra' && (
                  <button
                    onClick={() => playMessage(msg)}
                    className={cn('mt-2 flex items-center gap-1 text-[11px] font-bold', speakingId === msg.id ? 'text-ai-600' : 'text-forest-400 hover:text-brand-600')}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    {speakingId === msg.id ? t('result.stop') : t('result.listen')}
                  </button>
                )}
              </div>
            </div>
          ))}

          {thinking && (
            <div className="flex items-end gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-navy-900 shadow">
                <Bot className="h-4 w-4 text-white" />
              </span>
              <div className="rounded-2xl rounded-bl-md border border-forest-100 bg-white px-4 py-3 shadow-sm">
                <p className="flex items-center gap-2 text-sm font-semibold text-forest-500">
                  {t('cop.thinking')}
                  <span className="flex gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-400" style={{ animationDelay: '0ms' }} />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-400" style={{ animationDelay: '150ms' }} />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-400" style={{ animationDelay: '300ms' }} />
                  </span>
                </p>
              </div>
            </div>
          )}
        </div>

        {/* suggestion chips */}
        {copilot.length > 0 && (
          <div className="flex gap-2 overflow-x-auto border-t border-forest-100 bg-white px-4 py-2.5 no-scrollbar">
            {['cop.suggest.1', 'cop.suggest.2', 'cop.suggest.3', 'cop.suggest.4'].map((k) => (
              <button
                key={k}
                onClick={() => void send(t(k))}
                className="shrink-0 rounded-full border border-forest-200 bg-cream px-3 py-1.5 text-xs font-bold text-forest-700 transition hover:border-brand-300 hover:text-brand-700"
              >
                {t(k)}
              </button>
            ))}
          </div>
        )}

        {/* input */}
        <div className="border-t border-forest-100 bg-white p-3 sm:p-4">
          <div className="flex items-center gap-2">
            <button
              onClick={toggleMic}
              className={cn(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition',
                listening ? 'border-ember-400 bg-ember-500 text-white animate-pulseGlow' : 'border-forest-200 bg-white text-forest-500 hover:border-brand-300 hover:text-brand-600',
              )}
              aria-label={t('cop.speak')}
              title={t('cop.speak')}
            >
              {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void send()}
              placeholder={listening ? t('cop.listening') : t('cop.placeholder')}
              className="h-11 min-w-0 flex-1 rounded-xl border border-forest-200 bg-cream px-4 text-sm font-semibold text-navy-950 outline-none transition placeholder:text-forest-400 focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-100"
            />
            <button
              onClick={() => void send()}
              disabled={!input.trim() || thinking}
              className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 px-4 text-sm font-extrabold text-white shadow-lg shadow-brand-600/25 transition hover:brightness-110 disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">{t('cop.send')}</span>
            </button>
          </div>
          <p className="mt-2 text-center text-[10px] font-semibold text-forest-400">
            {ttsSupported() ? '🔊' : ''} {sttSupported() ? '🎤' : ''} {t('common.powered')}
          </p>
        </div>
      </Card>
    </div>
  )
}
