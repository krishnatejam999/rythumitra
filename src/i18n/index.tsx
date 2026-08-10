import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Language } from '../types'
import { en } from './en'
import { te } from './te'
import { hi } from './hi'
import { ta } from './ta'
import { kn } from './kn'
import { mr } from './mr'
import { bn } from './bn'
import { extra } from './extra'

const DICTIONARIES: Record<Language, Record<string, string>> = {
  en: { ...en, ...extra.en },
  te: { ...te, ...extra.te },
  hi: { ...hi, ...extra.hi },
  ta: { ...ta, ...extra.ta },
  kn: { ...kn, ...extra.kn },
  mr: { ...mr, ...extra.mr },
  bn: { ...bn, ...extra.bn },
}

export const LANGUAGES: {
  code: Language
  native: string
  english: string
  flag: string
  speech: string // BCP-47 for Web Speech API
}[] = [
  { code: 'en', native: 'English', english: 'English', flag: '🇬🇧', speech: 'en-IN' },
  { code: 'te', native: 'తెలుగు', english: 'Telugu', flag: '🇮🇳', speech: 'te-IN' },
  { code: 'hi', native: 'हिन्दी', english: 'Hindi', flag: '🇮🇳', speech: 'hi-IN' },
  { code: 'ta', native: 'தமிழ்', english: 'Tamil', flag: '🇮🇳', speech: 'ta-IN' },
  { code: 'kn', native: 'ಕನ್ನಡ', english: 'Kannada', flag: '🇮🇳', speech: 'kn-IN' },
  { code: 'mr', native: 'मराठी', english: 'Marathi', flag: '🇮🇳', speech: 'mr-IN' },
  { code: 'bn', native: 'বাংলা', english: 'Bengali', flag: '🇮🇳', speech: 'bn-IN' },
]

export const CROP_NAMES: Record<Language, Record<string, string>> = {
  en: { tomato: 'Tomato', rice: 'Rice', cotton: 'Cotton', wheat: 'Wheat', sugarcane: 'Sugarcane', chili: 'Chili', potato: 'Potato' },
  te: { tomato: 'టమాటా', rice: 'వరి', cotton: 'పత్తి', wheat: 'గోధుమ', sugarcane: 'చెరకు', chili: 'మిరప', potato: 'బంగాళాదుంప' },
  hi: { tomato: 'टमाटर', rice: 'धान', cotton: 'कपास', wheat: 'गेहूँ', sugarcane: 'गन्ना', chili: 'मिर्च', potato: 'आलू' },
  ta: { tomato: 'தக்காளி', rice: 'நெல்', cotton: 'பருத்தி', wheat: 'கோதுமை', sugarcane: 'கரும்பு', chili: 'மிளகாய்', potato: 'உருளைக்கிழங்கு' },
  kn: { tomato: 'ಟೊಮೇಟೊ', rice: 'ಭತ್ತ', cotton: 'ಹತ್ತಿ', wheat: 'ಗೋಧಿ', sugarcane: 'ಕಬ್ಬು', chili: 'ಮೆಣಸಿನಕಾಯಿ', potato: 'ಆಲೂಗಡ್ಡೆ' },
  mr: { tomato: 'टोमॅटो', rice: 'भात', cotton: 'कापूस', wheat: 'गहू', sugarcane: 'ऊस', chili: 'मिरची', potato: 'बटाटा' },
  bn: { tomato: 'টমেটো', rice: 'ধান', cotton: 'তুলা', wheat: 'গম', sugarcane: 'আখ', chili: 'মরিচ', potato: 'আলু' },
}

interface I18nContextValue {
  lang: Language
  setLang: (l: Language) => void
  t: (key: string, vars?: Record<string, string | number>) => string
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'en',
  setLang: () => {},
  t: (k) => k,
})

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const stored = localStorage.getItem('rythumitra.lang') as Language | null
      if (stored && DICTIONARIES[stored]) return stored
    } catch {
      /* ignore */
    }
    return 'en'
  })

  const setLang = useCallback((l: Language) => {
    setLangState(l)
    try {
      localStorage.setItem('rythumitra.lang', l)
    } catch {
      /* ignore */
    }
    document.documentElement.lang = l
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      let s = DICTIONARIES[lang][key] ?? DICTIONARIES.en[key] ?? key
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          s = s.split(`{${k}}`).join(String(v))
        }
      }
      return s
    },
    [lang],
  )

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useI18n() {
  return useContext(I18nContext)
}
