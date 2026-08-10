// ============================================================
// RYTHUMITRA — Image Analysis (Demo Vision Pipeline)
// ------------------------------------------------------------
// This is a *prototype* computer-vision pipeline. It extracts
// simple, interpretable visual signals from the uploaded photo
// (colour ratios, lesion-like regions, texture) that drive the
// Demo AI Engine. A real model (TensorFlow / PyTorch / ONNX)
// can replace this module behind the same `analyzeImage` API.
// ============================================================

import type { AttentionPoint, VisualSignals } from '../types'

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024 // 20 MB
export const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export type ImageLoadErrorCode = 'unsupported' | 'tooLarge' | 'invalid' | 'decode'

export class ImageLoadError extends Error {
  code: ImageLoadErrorCode
  constructor(code: ImageLoadErrorCode) {
    super(code)
    this.code = code
  }
}

export interface LoadedImage {
  canvas: HTMLCanvasElement
  dataUrl: string
  thumbnail: string
}

export async function loadImageFile(file: File): Promise<LoadedImage> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new ImageLoadError('unsupported')
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ImageLoadError('tooLarge')
  }
  const dataUrl = await readAsDataUrl(file)
  const img = await decodeImage(dataUrl)
  const canvas = drawScaled(img, 1024)
  const thumbCanvas = drawScaled(img, 260)
  return {
    canvas,
    dataUrl: canvas.toDataURL('image/jpeg', 0.85),
    thumbnail: thumbCanvas.toDataURL('image/jpeg', 0.8),
  }
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new ImageLoadError('decode'))
    reader.readAsDataURL(file)
  })
}

function decodeImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new ImageLoadError('invalid'))
    img.src = dataUrl
  })
}

function drawScaled(img: HTMLImageElement, maxDim: number): HTMLCanvasElement {
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
  const w = Math.max(1, Math.round(img.width * scale))
  const h = Math.max(1, Math.round(img.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(img, 0, 0, w, h)
  return canvas
}

// ------------------------------------------------------------
// Visual signal extraction (adaptive to real photos)
// ------------------------------------------------------------
const GRID = 10

function quantile(sorted: Float32Array, q: number): number {
  if (!sorted.length) return 0
  const idx = Math.min(sorted.length - 1, Math.floor(q * (sorted.length - 1)))
  return sorted[idx]
}

export function analyzeCanvas(canvas: HTMLCanvasElement): VisualSignals {
  const size = 200
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(canvas, 0, 0, size, size)
  const data = ctx.getImageData(0, 0, size, size).data

  let green = 0
  let yellow = 0
  let brown = 0
  let dark = 0
  let lumaSum = 0
  let satSum = 0
  let texSum = 0
  const n = size * size

  const luma = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const r = data[i * 4]
    const g = data[i * 4 + 1]
    const b = data[i * 4 + 2]
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const lum = 0.299 * r + 0.587 * g + 0.114 * b
    luma[i] = lum
    lumaSum += lum
    satSum += max - min

    // Brightness-relative colour classification. Ratios to luminance make
    // detection robust to phone-photo exposure/lighting differences (a
    // dark photo of a green leaf still reads green, bright lesions still
    // read brown), unlike fixed absolute thresholds that fail on
    // underexposed or overexposed uploads.
    const rn = r / (lum || 1)
    const gn = g / (lum || 1)
    const bn = b / (lum || 1)
    const isGreen = gn > rn + 0.18 && gn > bn + 0.18 && lum > 42
    const isYellow = rn > gn * 0.92 && bn < rn * 0.5 && lum > 55
    const isBrown = r > g + 14 && g > b && r - g > lum * 0.05 && lum > 36 && max - min > 16
    if (isGreen) green++
    else if (isYellow) yellow++
    else if (isBrown) brown++
    if (lum < 70) dark++
  }

  // texture = mean absolute horizontal gradient
  let gradSum = 0
  for (let y = 0; y < size; y++) {
    for (let x = 1; x < size; x++) {
      gradSum += Math.abs(luma[y * size + x] - luma[y * size + x - 1])
    }
  }
  texSum = gradSum / (size * size)

  // ---- adaptive thresholds from the photo's own statistics ----
  const sorted = Float32Array.from(luma).sort()
  const meanLuma = lumaSum / n
  const p10 = quantile(sorted, 0.1)
  const p90 = quantile(sorted, 0.9)
  const range = Math.max(20, p90 - p10)
  // dark means noticeably darker than the image's own mid-range
  const darkThreshold = Math.min(105, Math.max(38, meanLuma - range * 0.42))
  // brown/lum thresholds scale with the photo's brightness
  const lumFloor = Math.max(26, meanLuma * 0.4)

  // lesion grid cells (brown dominance or darker-than-adaptive-threshold)
  const cell = size / GRID
  const lesionCells: boolean[] = new Array(GRID * GRID).fill(false)
  let spotCount = 0
  for (let cy = 0; cy < GRID; cy++) {
    for (let cx = 0; cx < GRID; cx++) {
      let hit = 0
      let total = 0
      for (let y = Math.floor(cy * cell); y < Math.floor((cy + 1) * cell); y++) {
        for (let x = Math.floor(cx * cell); x < Math.floor((cx + 1) * cell); x++) {
          total++
          const idx = y * size + x
          const r = data[idx * 4]
          const g = data[idx * 4 + 1]
          const b = data[idx * 4 + 2]
          // brownish: red-dominant and mid-brightness (excludes deep shadows)
          const brownish = r > g + 14 && r > b + 8 && luma[idx] > lumFloor
          // dark-but-green pixels are leaf shadow / healthy leaf in shade,
          // not lesions — only count dark pixels that are NOT green-dominant
          const shadow = luma[idx] < darkThreshold && !(g > r + 8 && g > b + 8 && luma[idx] > 30)
          if (shadow || brownish) hit++
        }
      }
      if (total > 0 && hit / total > 0.2) {
        lesionCells[cy * GRID + cx] = true
        spotCount++
      }
    }
  }

  const clusterCount = countClusters(lesionCells)

  const greenRatio = green / n
  const yellowRatio = yellow / n
  const brownRatio = brown / n
  const darkRatio = dark / n
  const affectedAreaPct = (spotCount / (GRID * GRID)) * 100

  return {
    greenRatio,
    yellowRatio,
    brownRatio,
    darkRatio,
    spotCount,
    clusterCount,
    texture: texSum / 255,
    meanLightness: lumaSum / n / 255,
    meanSaturation: satSum / n / 255,
    affectedAreaPct: Math.min(affectedAreaPct, 92),
  }
}

function countClusters(cells: boolean[]): number {
  const seen = new Set<number>()
  let clusters = 0
  for (let i = 0; i < cells.length; i++) {
    if (!cells[i] || seen.has(i)) continue
    clusters++
    const queue = [i]
    seen.add(i)
    while (queue.length) {
      const cur = queue.pop()!
      const x = cur % GRID
      const y = Math.floor(cur / GRID)
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx
        const ny = y + dy
        if (nx < 0 || ny < 0 || nx >= GRID || ny >= GRID) continue
        const ni = ny * GRID + nx
        if (cells[ni] && !seen.has(ni)) {
          seen.add(ni)
          queue.push(ni)
        }
      }
    }
  }
  return clusters
}

// ------------------------------------------------------------
// Attention map generation
// ------------------------------------------------------------
export function generateAttention(signals: VisualSignals): AttentionPoint[] {
  const points: AttentionPoint[] = []
  if (signals.spotCount > 0) {
    // deterministic pseudo-positions seeded from the signals themselves
    const seed = Math.floor(signals.brownRatio * 1000) + signals.spotCount * 37
    let s = seed || 7
    const rand = () => {
      s = (s * 16807) % 2147483647
      return s / 2147483647
    }
    const count = Math.min(5, Math.max(2, signals.clusterCount + 1))
    const spread = 0.32
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + rand() * 0.8
      const dist = 0.1 + rand() * spread
      const cx = 0.5 + Math.cos(angle) * dist
      const cy = 0.52 + Math.sin(angle) * dist * 0.8
      points.push({
        x: clamp01(cx),
        y: clamp01(cy),
        r: 0.12 + rand() * 0.16,
        intensity: clamp01(0.45 + (signals.affectedAreaPct / 100) * 0.5 + rand() * 0.15),
      })
    }
  } else {
    // healthy leaf — low-intensity attention across the leaf body
    points.push(
      { x: 0.42, y: 0.5, r: 0.18, intensity: 0.16 },
      { x: 0.6, y: 0.56, r: 0.14, intensity: 0.12 },
    )
  }
  return points
}

function clamp01(v: number) {
  return Math.min(1, Math.max(0, v))
}

// ------------------------------------------------------------
// Demo sample leaf — now rendered photo-style in samples.ts
// ------------------------------------------------------------
export { makeSampleLeaf } from './samples'
