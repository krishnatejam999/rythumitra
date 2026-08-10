// ============================================================
// RYTHUMITRA — Speech helpers (browser Web Speech API)
// TTS + STT with graceful degradation when unsupported.
// ============================================================

export function ttsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

let currentVoice: SpeechSynthesisUtterance | null = null

export function speak(text: string, lang: string): boolean {
  if (!ttsSupported()) return false
  try {
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = lang
    u.rate = 0.95
    u.pitch = 1
    const voices = window.speechSynthesis.getVoices()
    const match = voices.find((v) => v.lang.toLowerCase().replace('_', '-') === lang.toLowerCase())
    if (match) u.voice = match
    currentVoice = u
    window.speechSynthesis.speak(u)
    return true
  } catch {
    return false
  }
}

export function stopSpeaking() {
  if (ttsSupported()) {
    try {
      window.speechSynthesis.cancel()
    } catch {
      /* ignore */
    }
  }
  currentVoice = null
}

export function isSpeaking(): boolean {
  return !!currentVoice && ttsSupported() && window.speechSynthesis.speaking
}

export function sttSupported(): boolean {
  if (typeof window === 'undefined') return false
  const w = window as unknown as Record<string, unknown>
  return !!w.SpeechRecognition || !!w.webkitSpeechRecognition
}

export interface RecognizerHandlers {
  onResult: (text: string) => void
  onError: () => void
  onEnd: () => void
}

export function createRecognizer(lang: string, handlers: RecognizerHandlers): { start: () => void; stop: () => void } | null {
  if (!sttSupported()) return null
  const w = window as unknown as Record<string, new () => unknown>
  const Ctor = (w.SpeechRecognition ?? w.webkitSpeechRecognition) as new () => {
    lang: string
    interimResults: boolean
    maxAlternatives: number
    continuous: boolean
    onresult: (e: { resultIndex: number; results: { length: number; [i: number]: { isFinal: boolean; 0: { transcript: string } } } }) => void
    onerror: () => void
    onend: () => void
    start: () => void
    stop: () => void
  }
  const rec = new Ctor()
  rec.lang = lang
  rec.interimResults = false
  rec.maxAlternatives = 1
  rec.continuous = false
  rec.onresult = (e) => {
    const transcript = e.results[e.resultIndex]?.[0]?.transcript ?? ''
    if (e.results[e.resultIndex]?.isFinal && transcript) handlers.onResult(transcript)
  }
  rec.onerror = () => handlers.onError()
  rec.onend = () => handlers.onEnd()
  return {
    start: () => {
      try {
        rec.start()
      } catch {
        handlers.onError()
      }
    },
    stop: () => {
      try {
        rec.stop()
      } catch {
        /* ignore */
      }
    },
  }
}
