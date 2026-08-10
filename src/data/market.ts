// ============================================================
// RYTHUMITRA — Mandi Market (DEMO DATA)
// ------------------------------------------------------------
// Illustrative market prices used to demonstrate the "fair
// price intelligence" vision. These are SIMULATED demo values
// for the exhibition — NOT live mandi data. Live integration
// with e-NAM / APMC APIs is a future step.
// ============================================================

export interface MandiQuote {
  mandi: string
  state: string
  pricePerQuintal: number // ₹
  changePct: number // 7-day trend, +/-
  qtyArrivals: string // tonnes today (demo)
}

export interface MarketCrop {
  cropId: string // tomato | rice | cotton | wheat | sugarcane | chili
  unit: string // "quintal"
  avgPrice: number
  weekTrend: number[] // 7 daily prices (demo, ₹/quintal)
  quotes: MandiQuote[]
}

// Demo quotes — clearly illustrative, keyed to the demo farms' states.
export const MARKET: MarketCrop[] = [
  {
    cropId: 'tomato',
    unit: 'quintal',
    avgPrice: 1850,
    weekTrend: [1420, 1500, 1610, 1700, 1760, 1810, 1850],
    quotes: [
      { mandi: 'Warangal APMC', state: 'Telangana', pricePerQuintal: 1850, changePct: 7.4, qtyArrivals: '128 t' },
      { mandi: 'Ranga Reddy', state: 'Telangana', pricePerQuintal: 1790, changePct: 5.1, qtyArrivals: '96 t' },
      { mandi: 'Kurnool APMC', state: 'Andhra Pradesh', pricePerQuintal: 1720, changePct: 3.2, qtyArrivals: '74 t' },
    ],
  },
  {
    cropId: 'rice',
    unit: 'quintal',
    avgPrice: 2150,
    weekTrend: [2140, 2130, 2135, 2140, 2145, 2148, 2150],
    quotes: [
      { mandi: 'Vijayawada APMC', state: 'Andhra Pradesh', pricePerQuintal: 2150, changePct: 0.9, qtyArrivals: '410 t' },
      { mandi: 'Kakinada', state: 'Andhra Pradesh', pricePerQuintal: 2130, changePct: 0.4, qtyArrivals: '285 t' },
      { mandi: 'Nellore APMC', state: 'Andhra Pradesh', pricePerQuintal: 2140, changePct: 0.6, qtyArrivals: '230 t' },
    ],
  },
  {
    cropId: 'cotton',
    unit: 'quintal',
    avgPrice: 6850,
    weekTrend: [6720, 6740, 6770, 6790, 6810, 6830, 6850],
    quotes: [
      { mandi: 'Akola APMC', state: 'Maharashtra', pricePerQuintal: 6850, changePct: 1.6, qtyArrivals: '152 t' },
      { mandi: 'Nagpur', state: 'Maharashtra', pricePerQuintal: 6780, changePct: 1.1, qtyArrivals: '118 t' },
      { mandi: 'Yavatmal', state: 'Maharashtra', pricePerQuintal: 6710, changePct: 0.7, qtyArrivals: '93 t' },
    ],
  },
  {
    cropId: 'wheat',
    unit: 'quintal',
    avgPrice: 2275,
    weekTrend: [2260, 2265, 2268, 2270, 2272, 2274, 2275],
    quotes: [
      { mandi: 'Karnal APMC', state: 'Haryana', pricePerQuintal: 2275, changePct: 0.6, qtyArrivals: '520 t' },
      { mandi: 'Ludhiana', state: 'Punjab', pricePerQuintal: 2268, changePct: 0.4, qtyArrivals: '460 t' },
    ],
  },
  {
    cropId: 'sugarcane',
    unit: 'quintal',
    avgPrice: 340,
    weekTrend: [338, 339, 338, 340, 340, 341, 340],
    quotes: [
      { mandi: 'Kolhapur', state: 'Maharashtra', pricePerQuintal: 340, changePct: 0.3, qtyArrivals: '820 t' },
      { mandi: 'Muzaffarnagar', state: 'Uttar Pradesh', pricePerQuintal: 335, changePct: -0.2, qtyArrivals: '690 t' },
    ],
  },
  {
    cropId: 'chili',
    unit: 'quintal',
    avgPrice: 9200,
    weekTrend: [9100, 9150, 9180, 9200, 9220, 9190, 9200],
    quotes: [
      { mandi: 'Guntur APMC', state: 'Andhra Pradesh', pricePerQuintal: 9200, changePct: 1.1, qtyArrivals: '64 t' },
      { mandi: 'Warangal', state: 'Telangana', pricePerQuintal: 9050, changePct: 0.8, qtyArrivals: '41 t' },
    ],
  },
]

export const getMarketForCrop = (cropId: string): MarketCrop | undefined => MARKET.find((m) => m.cropId === cropId)
