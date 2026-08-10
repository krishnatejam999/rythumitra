// ============================================================
// RYTHUMITRA — Copilot NLU (rule-based, farm-data aware)
// ------------------------------------------------------------
// Understands questions in 7 languages and answers from the
// *current* farm state: weather, irrigation, latest scan,
// alerts, yield. A real LLM can replace this module behind the
// same `copilotReply` API.
// ============================================================

import type { Farm, Language, DiseasePrediction } from '../types'
import { CROP_NAMES } from '../i18n'
import { getMarketForCrop } from '../data/market'

export type Intent =
  | 'irrigation'
  | 'weather'
  | 'disease'
  | 'health'
  | 'yield'
  | 'nutrients'
  | 'monitor'
  | 'alerts'
  | 'schemes'
  | 'market'
  | 'explain'
  | 'thanks'
  | 'greet'
  | 'fallback'

type Lang = Language
type KeywordMap = Partial<Record<Lang, string[]>>

const KEYWORDS: Record<Intent, KeywordMap> = {
  thanks: {
    en: ['thank', 'thanks', 'dhanyavad', 'shukriya'],
    te: ['ధన్యవాదాలు', 'కృతజ్ఞతలు'],
    hi: ['धन्यवाद', 'शुक्रिया', 'थैंक्स'],
    ta: ['நன்றி', 'நன்றிகள்'],
    kn: ['ಧನ್ಯವಾದ', 'ಥ್ಯಾಂಕ್ಸ್'],
    mr: ['धन्यवाद', 'थँक्स'],
    bn: ['ধন্যবাদ', 'থ্যাংকস'],
  },
  greet: {
    en: ['hello', 'hi ', 'namaste', 'namaskar', 'vanakkam', 'hey', 'good morning', 'good evening'],
    te: ['హలో', 'నమస్తే', 'నమస్కారం'],
    hi: ['नमस्ते', 'नमस्कार', 'हैलो'],
    ta: ['வணக்கம்', 'ஹலோ'],
    kn: ['ನಮಸ್ಕಾರ', 'ಹಲೋ'],
    mr: ['नमस्कार', 'हॅलो'],
    bn: ['নমস্কার', 'হ্যালো'],
  },
  irrigation: {
    en: ['water', 'irrigat', 'paani', 'pani', 'neellu', 'neelu', 'sinchai', 'singhai', 'moisture', 'wet', 'thadi', 'nillu'],
    te: ['నీళ్లు', 'నీళ్ళు', 'నీరు', 'నీటిపారుదల', 'సించన', 'పెట్టాలా', 'తడి'],
    hi: ['पानी', 'सिंचाई', 'भिगो', 'सींच'],
    ta: ['தண்ணீர்', 'நீர்', 'பாசனம்', 'ஈரம்'],
    kn: ['ನೀರು', 'ನೀರಾವರಿ', 'ತೇವಾಂಶ'],
    mr: ['पाणी', 'सिंचन', 'ओल'],
    bn: ['জল', 'সেচ', 'ভেজা'],
  },
  weather: {
    en: ['weather', 'rain', 'temperature', 'heat', 'cold', 'sunny', 'humidity', 'varsham', 'barish', 'mausam', 'vathavaranam'],
    te: ['వాతావరణం', 'వర్షం', 'వాన', 'ఉష్ణోగ్రత', 'వేడి', 'తేమ'],
    hi: ['मौसम', 'बारिश', 'तापमान', 'गर्मी', 'नमी', 'बादल'],
    ta: ['வானிலை', 'மழை', 'வெப்பநிலை', 'வெப்பம்', 'ஈரப்பதம்'],
    kn: ['ಹವಾಮಾನ', 'ಮಳೆ', 'ಉಷ್ಣಾಂಶ', 'ಶಾಖ', 'ತೇವಾಂಶ'],
    mr: ['हवामान', 'पाऊस', 'तापमान', 'उष्णता', 'आर्द्रता'],
    bn: ['আবহাওয়া', 'বৃষ্টি', 'তাপমাত্রা', 'গরম', 'আর্দ্রতা'],
  },
  nutrients: {
    en: ['nutrient', 'fertilizer', 'nitrogen', 'phosphorus', 'potassium', 'npk', 'khad', 'urvarak'],
    te: ['పోషక', 'ఎరువు', 'నైట్రోజన్', 'ఫాస్పరస్', 'పొటాషియం'],
    hi: ['पोषक', 'खाद', 'नाइट्रोजन', 'फॉस्फोरस', 'पोटैशियम'],
    ta: ['ஊட்டச்சத்து', 'உரம்', 'நைட்ரஜன்', 'பாஸ்பரஸ்', 'பொட்டாசியம்'],
    kn: ['ಪೋಷಕ', 'ಗೊಬ್ಬರ', 'ಸಾರಜನಕ', 'ರಂಜಕ', 'ಪೊಟ್ಯಾಶಿಯಂ'],
    mr: ['पोषक', 'खत', 'नायट्रोजन', 'फॉस्फरस', 'पोटॅशियम'],
    bn: ['পুষ্টি', 'সার', 'নাইট্রোজেন', 'ফসফরাস', 'পটাশিয়াম'],
  },
  yield: {
    en: ['yield', 'produce', 'crop output', 'tons', 'harvest amount', 'digubadi', 'upaj'],
    te: ['దిగుబడి', 'పంట', 'ఉత్పత్తి', 'టన్నులు'],
    hi: ['उपज', 'उत्पादन', 'फसल कितनी', 'टन'],
    ta: ['மகசூல்', 'விளைச்சல்', 'உற்பத்தி', 'டன்'],
    kn: ['ಇಳುವರಿ', 'ಉತ್ಪಾದನೆ', 'ಟನ್'],
    mr: ['उत्पन्न', 'उत्पादन', 'टन'],
    bn: ['ফলন', 'উৎপাদন', 'টন'],
  },
  disease: {
    en: ['disease', 'blight', 'infection', 'spots', 'leaves turning', 'bimari', 'roga', 'vyadhi', 'fungus'],
    te: ['వ్యాధి', 'రోగం', 'బూజు', 'మచ్చలు', 'లక్షణాలు'],
    hi: ['बीमारी', 'रोग', 'रोगी', 'फफूंद', 'धब्बे'],
    ta: ['நோய்', 'பூஞ்சை', 'புள்ளிகள்', 'அறிகுறிகள்'],
    kn: ['ರೋಗ', 'ಶಿಲೀಂಧ್ರ', 'ಕಲೆಗಳು', 'ಲಕ್ಷಣ'],
    mr: ['रोग', 'बुरशी', 'डाग', 'लक्षणे'],
    bn: ['রোগ', 'ছত্রাক', 'দাগ', 'লক্ষণ'],
  },
  monitor: {
    en: ['monitor', 'watch', 'check tomorrow', 'inspect', 'look for', 'track'],
    te: ['గమనించ', 'పరిశీలించ', 'చూడాలి', 'ట్రాక్'],
    hi: ['ध्यान', 'जाँच', 'देखें', 'निगरानी'],
    ta: ['கவனிக்க', 'சரிபார்க்க', 'கண்காணிக்க'],
    kn: ['ಗಮನಿಸಿ', 'ಪರಿಶೀಲಿಸಿ', 'ನೋಡಿ'],
    mr: ['लक्ष', 'तपासणी', 'पहा'],
    bn: ['নজর', 'পরীক্ষা', 'দেখুন'],
  },
  alerts: {
    en: ['alert', 'notification', 'warning', 'eccharika', 'alert message'],
    te: ['హెచ్చరిక', 'హెచ్చరించ'],
    hi: ['अलर्ट', 'चेतावनी'],
    ta: ['எச்சரிக்கை', 'எச்சரிக்க'],
    kn: ['ಎಚ್ಚರಿಕೆ', 'ಎಚ್ಚರಿಸು'],
    mr: ['सूचना', 'इशारा'],
    bn: ['সতর্কতা', 'সতর্ক'],
  },
  health: {
    en: ['healthy', 'health', 'fine', 'good condition', 'aarogyam', 'swasth', 'crop status'],
    te: ['ఆరోగ్యం', 'బాగుందా', 'పరిస్థితి'],
    hi: ['स्वस्थ', 'स्वास्थ्य', 'ठीक'],
    ta: ['ஆரோக்கியம்', 'நலம்', 'சுகம்'],
    kn: ['ಆರೋಗ್ಯ', 'ಆರೋಗ್ಯಕರ'],
    mr: ['आरोग्य', 'निरोगी'],
    bn: ['স্বাস্থ্য', 'সুস্থ'],
  },
  schemes: {
    en: ['scheme', 'pm-kisan', 'pmkisan', 'kisan credit', 'kcc', 'pmfby', 'insurance', 'subsidy', 'soil health card', 'enam', 'sarkari', 'yojana', 'grant', 'loan'],
    te: ['పథకం', 'పథకాలు', 'బీమా', 'రాయితీ', 'రుణం', 'కిసాన్', 'క్రెడిట్ కార్డ్', 'నేల ఆరోగ్యం'],
    hi: ['योजना', 'स्कीम', 'बीमा', 'सब्सिडी', 'ऋण', 'किसान क्रेडिट', 'मृदा स्वास्थ्य'],
    ta: ['திட்டம்', 'திட்டங்கள்', 'காப்பீடு', 'மானியம்', 'கடன்', 'கிசான்', 'மண் ஆரோக்கியம்'],
    kn: ['ಯೋಜನೆ', 'ಯೋಜನೆಗಳು', 'ವಿಮೆ', 'ಸಹಾಯಧನ', 'ಸಾಲ', 'ಕಿಸಾನ್', 'ಮಣ್ಣಿನ ಆರೋಗ್ಯ'],
    mr: ['योजना', 'योजना', 'विमा', 'अनुदान', 'कर्ज', 'किसान क्रेडिट', 'मृदा आरोग्य'],
    bn: ['প্রকল্প', 'স্কিম', 'বীমা', 'ভর্তুকি', 'ঋণ', 'কিষাণ', 'মাটি স্বাস্থ্য'],
  },
  market: {
    en: ['price', 'mandi', 'market', 'sell', 'rate', 'quintal', 'selling', 'nam', 'beeda'],
    te: ['ధర', 'మండీ', 'మార్కెట్', 'అమ్మకం', 'రేటు', 'క్వింటాల్'],
    hi: ['भाव', 'मंडी', 'बाज़ार', 'बेचना', 'रेट', 'क्विंटल'],
    ta: ['விலை', 'மண்டி', 'சந்தை', 'விற்பனை', 'விகிதம்', 'குவிண்டால்'],
    kn: ['ಬೆಲೆ', 'ಮಂಡಿ', 'ಮಾರುಕಟ್ಟೆ', 'ಮಾರಾಟ', 'ದರ', 'ಕ್ವಿಂಟಾಲ್'],
    mr: ['भाव', 'मंडी', 'बाजार', 'विक्री', 'दर', 'क्विंटल'],
    bn: ['দাম', 'মণ্ডি', 'বাজার', 'বিক্রি', 'রেট', 'কুইন্টাল'],
  },
  explain: {
    en: ['why', 'reason', 'because', 'explain'],
    te: ['ఎందుకు', 'కారణం', 'వివరించు'],
    hi: ['क्यों', 'कारण', 'समझाओ'],
    ta: ['ஏன்', 'காரணம்', 'விளக்கு'],
    kn: ['ಏಕೆ', 'ಕಾರಣ', 'ವಿವರಿಸಿ'],
    mr: ['का', 'कारण', 'स्पष्ट करा'],
    bn: ['কেন', 'কারণ', 'ব্যাখ্যা'],
  },
  fallback: {},
}

const PRIORITY: Intent[] = [
  'thanks',
  'greet',
  'irrigation',
  'weather',
  'nutrients',
  'yield',
  'disease',
  'monitor',
  'alerts',
  'schemes',
  'market',
  'health',
  'explain',
]

export function detectIntent(question: string, lang: Language): Intent {
  const q = question.toLowerCase()
  let best: Intent = 'fallback'
  let bestScore = 0
  for (const intent of PRIORITY) {
    const words = KEYWORDS[intent][lang] ?? KEYWORDS[intent].en ?? []
    // English queries also match the transliterated keywords
    const combined = lang === 'en' ? [...words, ...(KEYWORDS[intent].hi ?? [])] : words
    let score = 0
    for (const w of combined) {
      if (w && q.includes(w.toLowerCase())) score++
    }
    // 'why' on its own is only meaningful with a scan context
    if (intent === 'explain' && score > 0 && !/why|ఎందుకు|क्यों|ஏன்|ಏಕೆ|का|কেন/.test(q)) score = 0
    if (score > bestScore) {
      bestScore = score
      best = intent
    }
  }
  if (best === 'explain' && bestScore === 0) best = 'fallback'
  return best
}

type TFunc = (key: string, vars?: Record<string, string | number>) => string

export function copilotReply(
  question: string,
  farm: Farm,
  lang: Language,
  t: TFunc,
  latestScan?: DiseasePrediction | null,
): { text: string; intent: Intent } {
  const intent = detectIntent(question, lang)
  const crop = CROP_NAMES[lang]?.[farm.id] ?? farm.crop
  const w0 = farm.weather[0]
  const w1 = farm.weather[1]
  const today = farm.irrigation[0]
  const tomorrow = farm.irrigation[1]

  const recLabel = (rec: string) =>
    rec === 'no' ? t('irr.doNot') : rec === 'light' ? t('irr.light') : t('irr.irrigate')

  const nutrientLabel = (n: string) => (n === 'Low' ? t('nut.low') : n === 'Normal' ? t('nut.normal') : t('nut.optimal'))

  switch (intent) {
    case 'greet':
      return {
        intent,
        text: t('cp.greet', { crop, farm: farm.name }),
      }
    case 'thanks':
      return { intent, text: t('cp.thanks') }

    case 'irrigation': {
      if (tomorrow && tomorrow.rainProbPct >= 50) {
        return {
          intent,
          text: t('cp.irrigation.tomorrow', {
            rain: tomorrow.rainProbPct,
            moist: Math.round(farm.soilMoisturePct),
          }),
        }
      }
      if (today) {
        return {
          intent,
          text: t('cp.irrigation.now', {
            rec: recLabel(today.recommendation),
            rain: today.rainProbPct,
            moist: Math.round(today.soilMoisturePct),
          }),
        }
      }
      return {
        intent,
        text: t('cp.water', {
          status: waterStatus(farm, t),
          moist: Math.round(farm.soilMoisturePct),
        }),
      }
    }

    case 'weather':
      if (/tomorrow|రేపు|कल|நாளை|ನಾಳೆ|उद्या|আগামীকাল/.test(question)) {
        return {
          intent,
          text: t('cp.weather.tomorrow', {
            temp: w1.tempC,
            hum: w1.humidityPct,
            rain: w1.rainProbPct,
          }),
        }
      }
      return {
        intent,
        text: t('cp.weather.today', {
          temp: w0.tempC,
          hum: w0.humidityPct,
          rain: w0.rainProbPct,
          cond: t(`weather.c.${w0.condition}`),
        }),
      }

    case 'disease': {
      if (latestScan) {
        return {
          intent,
          text: t('cp.disease', {
            crop,
            condition: latestScan.condition,
            conf: Math.round(latestScan.confidence * 100),
            risk: t(`risk.${latestScan.risk.toLowerCase()}`),
          }),
        }
      }
      const riskLabel = t(`risk.${farm.baseRisk.toLowerCase()}`)
      return {
        intent,
        text: t('cp.disease', {
          crop,
          condition: '—',
          conf: 0,
          risk: riskLabel,
        }).replace('0%', t('result.badge')),
      }
    }

    case 'health': {
      const b = farm.healthBreakdown
      const entries: [string, number][] = [
        [t('health.crop'), b.crop],
        [t('health.water'), b.water],
        [t('health.disease'), b.disease],
        [t('health.weather'), b.weather],
        [t('health.nutrient'), b.nutrient],
      ]
      entries.sort((x, y) => y[1] - x[1])
      return {
        intent,
        text: t('cp.health', {
          score: farm.healthScore,
          best: entries[0][0],
          worst: entries[entries.length - 1][0],
        }),
      }
    }

    case 'yield':
      return {
        intent,
        text: t('cp.yield', {
          current: farm.yield.current,
          best: farm.yield.bestCase,
          riskAdj: farm.yield.riskAdjusted,
        }),
      }

    case 'nutrients':
      return {
        intent,
        text: t('cp.nutrients', {
          n: nutrientLabel(farm.nutrients.nitrogen),
          p: nutrientLabel(farm.nutrients.phosphorus),
          k: nutrientLabel(farm.nutrients.potassium),
        }),
      }

    case 'monitor': {
      const items: string[] = []
      if (farm.weather[1].rainProbPct >= 50) items.push(t('weather.insight2'))
      items.push(t('adv.inspectLeaves'), t('adv.watchHumidity'), t('adv.checkNeighbors'))
      return { intent, text: t('cp.monitor', { items: items.slice(0, 3).join(', ') }) }
    }

    case 'alerts': {
      const active = farm.alerts.filter((a) => !a.read)
      if (!active.length) {
        return { intent, text: t('alerts.noAlerts') }
      }
      return {
        intent,
        text: t('cp.alerts', { n: active.length, top: active[0].title }),
      }
    }

    case 'schemes': {
      const names = t('cp.schemes.names')
      return { intent, text: t('cp.schemes', { names }) }
    }

    case 'market': {
      const m = getMarketForCrop(farm.id)
      const price = m ? m.avgPrice.toLocaleString('en-IN') : '—'
      const mandi = m && m.quotes[0] ? m.quotes[0].mandi : t('cp.market.mandi')
      return {
        intent,
        text: t('cp.market', {
          crop,
          price,
          mandi,
        }),
      }
    }

    case 'explain': {
      if (latestScan) {
        const evidence = latestScan.evidence
          .map((e) => (e.text ? e.text : t(e.key ?? '', e.vars)))
          .slice(0, 2)
          .join('; ')
        return {
          intent,
          text: t('cp.explainScan', {
            condition: latestScan.condition,
            evidence: evidence || t('weFound.discolour'),
            risk: t(`risk.${latestScan.risk.toLowerCase()}`),
          }),
        }
      }
      return { intent, text: t('cop.fallback') }
    }

    default:
      return { intent, text: t('cop.fallback') }
  }
}

function waterStatus(farm: Farm, t: TFunc): string {
  const m = farm.soilMoisturePct
  if (m >= 70) return t('status.good')
  if (m >= 50) return t('status.fair')
  return t('status.stress')
}
