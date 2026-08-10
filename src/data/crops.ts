// ============================================================
// RYTHUMITRA — Crop Catalog (frontend mirror of data/crops.json)
// Single source of agronomic facts used by the Onboarding form,
// the Seed & Fertilizer Calculator and the Crop Calendar.
// ============================================================

export interface CropProfile {
  id: string
  name: string
  emoji: string
  accent: string
  stages: string[]
  defaultStage: string
  daysToHarvest: number
  tempRange: [number, number]
  humidityRange: [number, number]
  seedRatePerAcre: number
  seedUnit: string
  fertilizerPerAcreKg: { N: number; P: number; K: number }
  diseases: string[]
  yieldRangeTonsPerAcre: [number, number]
  irrigationDaysGap: number
}

export const CROPS: CropProfile[] = [
  {
    id: 'tomato',
    name: 'Tomato',
    emoji: '🍅',
    accent: '#e35d5d',
    stages: ['Seedling', 'Vegetative', 'Flowering', 'Fruiting', 'Ripening'],
    defaultStage: 'Flowering',
    daysToHarvest: 75,
    tempRange: [25, 33],
    humidityRange: [55, 80],
    seedRatePerAcre: 120,
    seedUnit: 'grams',
    fertilizerPerAcreKg: { N: 120, P: 80, K: 60 },
    diseases: ['earlyBlight', 'lateBlight', 'yellowLeafCurl', 'powderyMildew', 'suckingPests'],
    yieldRangeTonsPerAcre: [3.5, 6.5],
    irrigationDaysGap: 2,
  },
  {
    id: 'rice',
    name: 'Rice',
    emoji: '🌾',
    accent: '#6aa95f',
    stages: ['Transplanting', 'Tillering', 'Panicle', 'Ripening', 'Maturity'],
    defaultStage: 'Panicle',
    daysToHarvest: 120,
    tempRange: [25, 34],
    humidityRange: [70, 92],
    seedRatePerAcre: 40,
    seedUnit: 'kg',
    fertilizerPerAcreKg: { N: 100, P: 50, K: 50 },
    diseases: ['riceBlast', 'bacterialBlight', 'brownSpot', 'suckingPests'],
    yieldRangeTonsPerAcre: [2.5, 4.5],
    irrigationDaysGap: 1,
  },
  {
    id: 'cotton',
    name: 'Cotton',
    emoji: '🌿',
    accent: '#3f7f5f',
    stages: ['Vegetative', 'Flowering', 'Boll formation', 'Maturity'],
    defaultStage: 'Boll formation',
    daysToHarvest: 165,
    tempRange: [28, 38],
    humidityRange: [40, 60],
    seedRatePerAcre: 4.5,
    seedUnit: 'kg',
    fertilizerPerAcreKg: { N: 60, P: 30, K: 30 },
    diseases: ['cottonLeafCurl', 'suckingPests', 'nutrientDeficiency'],
    yieldRangeTonsPerAcre: [1.2, 2.5],
    irrigationDaysGap: 3,
  },
  {
    id: 'wheat',
    name: 'Wheat',
    emoji: '🌾',
    accent: '#d9a441',
    stages: ['Germination', 'Tillering', 'Booting', 'Heading', 'Ripening'],
    defaultStage: 'Tillering',
    daysToHarvest: 140,
    tempRange: [15, 25],
    humidityRange: [45, 70],
    seedRatePerAcre: 45,
    seedUnit: 'kg',
    fertilizerPerAcreKg: { N: 90, P: 60, K: 40 },
    diseases: ['wheatRust', 'nutrientDeficiency', 'suckingPests'],
    yieldRangeTonsPerAcre: [2.0, 3.5],
    irrigationDaysGap: 4,
  },
  {
    id: 'sugarcane',
    name: 'Sugarcane',
    emoji: '🎋',
    accent: '#4d9b4f',
    stages: ['Germination', 'Tillering', 'Grand growth', 'Ripening'],
    defaultStage: 'Grand growth',
    daysToHarvest: 330,
    tempRange: [22, 34],
    humidityRange: [60, 85],
    seedRatePerAcre: 2000,
    seedUnit: 'kg (setts)',
    fertilizerPerAcreKg: { N: 150, P: 60, K: 60 },
    diseases: ['sugarcaneRedRot', 'suckingPests', 'nutrientDeficiency'],
    yieldRangeTonsPerAcre: [25, 45],
    irrigationDaysGap: 2,
  },
  {
    id: 'chili',
    name: 'Chili',
    emoji: '🌶️',
    accent: '#d44f3a',
    stages: ['Seedling', 'Vegetative', 'Flowering', 'Fruiting'],
    defaultStage: 'Flowering',
    daysToHarvest: 90,
    tempRange: [22, 32],
    humidityRange: [50, 75],
    seedRatePerAcre: 350,
    seedUnit: 'grams',
    fertilizerPerAcreKg: { N: 100, P: 60, K: 50 },
    diseases: ['yellowLeafCurl', 'powderyMildew', 'suckingPests'],
    yieldRangeTonsPerAcre: [1.5, 3.0],
    irrigationDaysGap: 2,
  },
  {
    id: 'potato',
    name: 'Potato',
    emoji: '🥔',
    accent: '#c98f4e',
    stages: ['Sprouting', 'Vegetative', 'Tuber initiation', 'Maturity'],
    defaultStage: 'Vegetative',
    daysToHarvest: 95,
    tempRange: [18, 27],
    humidityRange: [55, 80],
    seedRatePerAcre: 750,
    seedUnit: 'kg (tubers)',
    fertilizerPerAcreKg: { N: 100, P: 80, K: 120 },
    diseases: ['earlyBlight', 'lateBlight', 'nutrientDeficiency'],
    yieldRangeTonsPerAcre: [8, 15],
    irrigationDaysGap: 2,
  },
]

export const getCrop = (id: string): CropProfile | undefined => CROPS.find((c) => c.id === id)

/** Maps a server farm's crop name back to a profile id. */
export const cropIdByName = (name: string): string | undefined => {
  const hit = CROPS.find((c) => c.name.toLowerCase() === String(name || '').toLowerCase())
  return hit?.id
}
