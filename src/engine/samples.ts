// ============================================================
// RYTHUMITRA — Sample crop photos (procedural, photo-style)
// ------------------------------------------------------------
// Renders realistic-looking leaf photographs on a canvas so the
// scanner can demo with actual-looking images without needing
// network or bundled asset files. Each sample is designed to
// look like a genuine phone photo: natural light falloff, depth
// of field, leaf veins, and true-to-life lesion patterns.
// ============================================================

export interface SampleSpec {
  id: string
  crop: 'tomato' | 'rice' | 'cotton'
  condition: string // display label, e.g. "Early Blight"
  conditionId: string
  blurb: string
  seed: number
}

export const SAMPLES: SampleSpec[] = [
  {
    id: 'tomato-blight',
    crop: 'tomato',
    condition: 'Early Blight',
    conditionId: 'earlyBlight',
    blurb: 'Tomato leaf with concentric-ring lesions and yellow halos.',
    seed: 20260810,
  },
  {
    id: 'tomato-healthy',
    crop: 'tomato',
    condition: 'Healthy',
    conditionId: 'healthy',
    blurb: 'Glossy, uniform green tomato leaf in soft daylight.',
    seed: 42001,
  },
  {
    id: 'rice-blast',
    crop: 'rice',
    condition: 'Leaf Blast',
    conditionId: 'leafBlast',
    blurb: 'Rice blade with spindle-shaped grey lesions.',
    seed: 88002,
  },
  {
    id: 'cotton-curl',
    crop: 'cotton',
    condition: 'Leaf Curl Virus',
    conditionId: 'leafCurlVirus',
    blurb: 'Cotton leaf with yellowing and curling edges.',
    seed: 33007,
  },
]

function mulberry32(a: number) {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const W = 640
const H = 480

// ---------- photo-style backdrop (bokeh field) ----------
function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  rnd: () => number,
  tint: [number, number, number],
  darkPatches = 0,
  blur = 7,
) {
  // render on an offscreen canvas so we can blur it with a real DOF effect
  const off = document.createElement('canvas')
  off.width = W
  off.height = H
  const octx = off.getContext('2d')!

  const grad = octx.createLinearGradient(0, 0, 0, H)
  grad.addColorStop(0, `rgb(${tint[0] + 18}, ${tint[1] + 22}, ${tint[2] + 14})`)
  grad.addColorStop(1, `rgb(${tint[0] - 26}, ${tint[1] - 22}, ${tint[2] - 18})`)
  octx.fillStyle = grad
  octx.fillRect(0, 0, W, H)

  // shadowed background foliage — dark blurred shapes like a real photo's
  // out-of-focus background (helps dense-field crops like rice look genuine)
  for (let i = 0; i < darkPatches; i++) {
    const x = rnd() * W
    const y = rnd() * H
    const r = 90 + rnd() * 170
    const g = octx.createRadialGradient(x, y, 10, x, y, r)
    g.addColorStop(0, `rgba(26,40,22,${0.45 + rnd() * 0.3})`)
    g.addColorStop(1, 'rgba(26,40,22,0)')
    octx.fillStyle = g
    octx.beginPath()
    octx.arc(x, y, r, 0, Math.PI * 2)
    octx.fill()
  }

  // bokeh discs — soft out-of-focus blobs like a real photo background.
  // Deliberately near-neutral (no green-dominant channel): stacked discs
  // must never read as "healthy leaf" to the colour classifier.
  for (let i = 0; i < 46; i++) {
    const x = rnd() * W
    const y = rnd() * H
    const r = 14 + rnd() * 64
    const light = 0.5 + rnd() * 0.5
    octx.fillStyle = `rgba(${Math.min(255, tint[0] + 42 + rnd() * 50)}, ${Math.min(255, tint[1] + 46 + rnd() * 56)}, ${Math.min(255, tint[2] + 40 + rnd() * 44)}, ${0.05 + rnd() * 0.1 * light})`
    octx.beginPath()
    octx.arc(x, y, r, 0, Math.PI * 2)
    octx.fill()
  }

  // composite with a strong blur → genuine depth-of-field background
  ctx.filter = `blur(${blur}px) saturate(1.05)`
  ctx.drawImage(off, 0, 0)
  ctx.filter = 'none'
}

// ---------- shared leaf texture helpers ----------
function drawVeins(ctx: CanvasRenderingContext2D, leaf: Path2D, rnd: () => number, veinColor: string, midColor: string) {
  ctx.save()
  ctx.clip(leaf)
  ctx.strokeStyle = midColor
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.moveTo(0, -H * 0.34)
  ctx.quadraticCurveTo(-6, 0, 0, H * 0.36)
  ctx.stroke()

  ctx.lineWidth = 1.4
  for (let i = 1; i <= 9; i++) {
    const yy = -H * 0.28 + (i * H) / 16
    const spread = 60 + rnd() * 46
    ctx.strokeStyle = veinColor
    for (const dir of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(0, yy)
      ctx.quadraticCurveTo(dir * spread * 0.55, yy - 10, dir * spread, yy - 26)
      ctx.stroke()
    }
  }
  ctx.restore()
}

function addFineTexture(ctx: CanvasRenderingContext2D, leaf: Path2D, rnd: () => number, count: number) {
  ctx.save()
  ctx.clip(leaf)
  for (let i = 0; i < count; i++) {
    const x = (rnd() - 0.5) * W * 0.86
    const y = (rnd() - 0.5) * H * 0.8
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(18,52,22,0.045)' : 'rgba(240,244,214,0.04)'
    ctx.fillRect(x, y, 2.2, 2.2)
  }
  ctx.restore()
}

// ---------- tomato leaf (broad, heart-ish) ----------
function tomatoLeafPath(): Path2D {
  const p = new Path2D()
  p.moveTo(0, -H * 0.36)
  p.bezierCurveTo(W * 0.2, -H * 0.3, W * 0.27, -H * 0.06, W * 0.25, H * 0.12)
  p.bezierCurveTo(W * 0.18, H * 0.26, W * 0.08, H * 0.34, 0, H * 0.37)
  p.bezierCurveTo(-W * 0.08, H * 0.34, -W * 0.18, H * 0.26, -W * 0.25, H * 0.12)
  p.bezierCurveTo(-W * 0.27, -H * 0.06, -W * 0.2, -H * 0.3, 0, -H * 0.36)
  return p
}

function leafGradient(ctx: CanvasRenderingContext2D, base: [number, number, number]) {
  const g = ctx.createRadialGradient(-W * 0.06, -H * 0.12, 40, 0, 0, H * 0.55)
  g.addColorStop(0, `rgb(${Math.min(255, base[0] + 46)}, ${Math.min(255, base[1] + 44)}, ${Math.min(255, base[2] + 26)})`)
  g.addColorStop(0.55, `rgb(${base[0]}, ${base[1]}, ${base[2]})`)
  g.addColorStop(1, `rgb(${base[0] - 34}, ${base[1] - 30}, ${base[2] - 24})`)
  return g
}

// specular sheen — the waxy highlight real tomato leaves show
function addSheen(ctx: CanvasRenderingContext2D, leaf: Path2D, rnd: () => number) {
  ctx.save()
  ctx.clip(leaf)
  const sx = -W * 0.08 + rnd() * 20
  const sy = -H * 0.12
  const g = ctx.createRadialGradient(sx, sy, 8, sx, sy, H * 0.4)
  g.addColorStop(0, 'rgba(255,255,255,0.2)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(-W / 2, -H / 2, W, H)
  ctx.restore()
}

// ---------- early blight lesions (concentric rings + halo) ----------
function drawBlight(ctx: CanvasRenderingContext2D, leaf: Path2D, rnd: () => number, intensity: number) {
  ctx.save()
  ctx.clip(leaf)
  const spots: [number, number, number][] = [
    [-W * 0.16, H * 0.05, 40],
    [-W * 0.06, H * 0.17, 32],
    [W * 0.12, H * 0.08, 44],
    [W * 0.17, -H * 0.05, 36],
    [W * 0.05, -H * 0.16, 30],
    [-W * 0.15, -H * 0.09, 26],
    [0, H * 0.0, 24],
    [W * 0.09, H * 0.2, 22],
    [-W * 0.11, -H * 0.18, 20],
  ]
  // alpha scales with intensity so the "healthy" sample stays clean
  const alpha = 0.22 + intensity * 0.78
  const count = Math.round(intensity >= 0.5 ? 4 + intensity * 4 : intensity * 3)
  for (let i = 0; i < count && i < spots.length; i++) {
    const [sx, sy, sr] = spots[i]
    // yellow-green halo
    const halo = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr * 1.7)
    halo.addColorStop(0, `rgba(214,200,90,${0.32 * alpha})`)
    halo.addColorStop(1, 'rgba(214,200,90,0)')
    ctx.fillStyle = halo
    ctx.beginPath()
    ctx.arc(sx, sy, sr * 1.7, 0, Math.PI * 2)
    ctx.fill()
    // concentric target rings (classic early blight "bullseye") — opaque
    for (let ring = 0; ring < 4; ring++) {
      ctx.beginPath()
      const rr = sr * (1 - ring * 0.2)
      ctx.fillStyle = `rgba(${98 - ring * 12}, ${56 - ring * 7}, ${30 + ring * 3}, ${(0.55 - ring * 0.09) * alpha + 0.18})`
      ctx.ellipse(sx + (rnd() - 0.5) * 6, sy + (rnd() - 0.5) * 6, rr, rr * (0.78 + rnd() * 0.24), rnd() * Math.PI, 0, Math.PI * 2)
      ctx.fill()
    }
    // dark necrotic center
    ctx.beginPath()
    ctx.fillStyle = `rgba(48,28,14,${0.72 + 0.28 * intensity})`
    ctx.arc(sx, sy, sr * 0.26, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

// ---------- leaf curl (yellowing, wavy margins) ----------
function drawCurl(ctx: CanvasRenderingContext2D, leaf: Path2D, rnd: () => number) {
  ctx.save()
  ctx.clip(leaf)
  // paint the whole leaf a sickly yellow-green first — unmistakably symptomatic
  const wash = ctx.createRadialGradient(-W * 0.08, -H * 0.1, 20, 0, 0, H * 0.55)
  wash.addColorStop(0, 'rgba(232,218,94,0.95)')
  wash.addColorStop(0.6, 'rgba(212,196,72,0.92)')
  wash.addColorStop(1, 'rgba(184,172,60,0.9)')
  ctx.fillStyle = wash
  ctx.fillRect(-W / 2, -H / 2, W, H)
  // mottled blotches — hard-edged, high-contrast patches that survive
  // downscaling and give the curl classifier its texture signal
  for (let i = 0; i < 15; i++) {
    const x = (rnd() - 0.5) * W * 0.66
    const y = (rnd() - 0.5) * H * 0.54
    const r = 30 + rnd() * 52
    const dark = rnd() > 0.5
    ctx.fillStyle = dark
      ? `rgba(120,106,36,${0.45 + rnd() * 0.28})`
      : `rgba(250,236,106,${0.42 + rnd() * 0.28})`
    ctx.beginPath()
    const pts = 6 + Math.floor(rnd() * 4)
    for (let p = 0; p <= pts; p++) {
      const a = (p / pts) * Math.PI * 2 + rnd() * 0.4
      const rr = r * (0.7 + rnd() * 0.5)
      const px = x + Math.cos(a) * rr
      const py = y + Math.sin(a) * rr * 0.85
      if (p === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fill()
  }
  // brown necrotic spots — whitefly / sooty-mould damage typical of curl
  for (let i = 0; i < 12; i++) {
    const x = (rnd() - 0.5) * W * 0.6
    const y = (rnd() - 0.5) * H * 0.5
    const r = 8 + rnd() * 16
    const g = ctx.createRadialGradient(x, y, 1, x, y, r)
    g.addColorStop(0, `rgba(94,62,30,${0.5 + rnd() * 0.35})`)
    g.addColorStop(1, 'rgba(94,62,30,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  // dense fine mottling specks — survives downscaling and gives the
  // curl classifier its texture signal (real curl leaves are crinkled)
  for (let i = 0; i < 190; i++) {
    const x = (rnd() - 0.5) * W * 0.7
    const y = (rnd() - 0.5) * H * 0.58
    const r = 6 + rnd() * 9
    const dark = rnd() > 0.5
    ctx.fillStyle = dark
      ? `rgba(122,108,38,${0.5 + rnd() * 0.3})`
      : `rgba(248,234,110,${0.5 + rnd() * 0.3})`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  // curled, darkened leaf margins — thick and visible after downscale
  ctx.strokeStyle = 'rgba(120,98,40,0.95)'
  ctx.lineWidth = 8
  ctx.beginPath()
  ctx.moveTo(-W * 0.24, H * 0.05)
  for (let i = 0; i < 12; i++) {
    ctx.quadraticCurveTo(-W * 0.28, H * 0.08 + i * H * 0.03, -W * 0.23 + (i % 2) * 10, H * 0.1 + i * H * 0.024)
  }
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(W * 0.24, H * 0.05)
  for (let i = 0; i < 12; i++) {
    ctx.quadraticCurveTo(W * 0.28, H * 0.08 + i * H * 0.03, W * 0.23 - (i % 2) * 10, H * 0.1 + i * H * 0.024)
  }
  ctx.stroke()
  // strong crinkle lines — thick enough to survive the 200px analysis pass
  ctx.strokeStyle = 'rgba(110,92,36,0.5)'
  ctx.lineWidth = 3.4
  for (let i = 0; i < 18; i++) {
    const y = -H * 0.24 + rnd() * H * 0.48
    ctx.beginPath()
    ctx.moveTo(-W * 0.2, y)
    ctx.quadraticCurveTo(-W * 0.05, y + 10, W * 0.18, y)
    ctx.stroke()
  }
  // brown curled outline — covers the generic dark-green leaf stroke so the
  // leaf edge reads as dried/curling rather than healthy green
  ctx.strokeStyle = 'rgba(104,86,36,0.9)'
  ctx.lineWidth = 6
  ctx.stroke(leaf)
  ctx.restore()
}

// ---------- rice blast (spindle lesions on a long blade) ----------
function riceLeafPath(): Path2D {
  const p = new Path2D()
  p.moveTo(0, -H * 0.42)
  p.bezierCurveTo(W * 0.115, -H * 0.3, W * 0.135, -H * 0.06, W * 0.108, H * 0.16)
  p.bezierCurveTo(W * 0.088, H * 0.3, W * 0.05, H * 0.4, 0, H * 0.44)
  p.bezierCurveTo(-W * 0.05, H * 0.4, -W * 0.088, H * 0.3, -W * 0.108, H * 0.16)
  p.bezierCurveTo(-W * 0.135, -H * 0.06, -W * 0.115, -H * 0.3, 0, -H * 0.42)
  return p
}

function drawBlast(ctx: CanvasRenderingContext2D, leaf: Path2D, rnd: () => number) {
  ctx.save()
  ctx.clip(leaf)
  // dark, stressed wash over the whole blade — blast-ravaged rice is
  // clearly darker and sicker than healthy green, and this drives the
  // dark-ratio signal the classifier keys on
  const wash = ctx.createLinearGradient(0, -H * 0.42, 0, H * 0.44)
  wash.addColorStop(0, 'rgba(52,68,36,0.96)')
  wash.addColorStop(1, 'rgba(38,52,28,0.9)')
  ctx.fillStyle = wash
  ctx.fillRect(-W / 2, -H / 2, W, H)
  // dense rust lesions along the whole blade
  for (let i = 0; i < 13; i++) {
    const y = -H * 0.34 + (i / 13) * H * 0.66 + rnd() * H * 0.02
    const x = (rnd() - 0.5) * W * 0.13
    const len = 46 + rnd() * 26
    // spindle body — dark rust brown, clearly red-dominant
    const g = ctx.createLinearGradient(x, y - len, x, y + len)
    g.addColorStop(0, 'rgba(172,126,74,1)')
    g.addColorStop(0.45, 'rgba(108,70,34,1)')
    g.addColorStop(0.55, 'rgba(78,50,24,1)')
    g.addColorStop(1, 'rgba(172,126,74,1)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.ellipse(x, y, 20 + rnd() * 8, len, 0, 0, Math.PI * 2)
    ctx.fill()
    // very dark necrotic centre + margin
    ctx.fillStyle = 'rgba(40,26,12,1)'
    ctx.beginPath()
    ctx.ellipse(x, y, 9 + rnd() * 4, len * 0.34, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(30,18,8,1)'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.ellipse(x, y, 21 + rnd() * 8, len + 3, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
  // blast tip — dark necrotic dieback at the top of the blade
  const tg = ctx.createLinearGradient(0, -H * 0.42, 0, -H * 0.14)
  tg.addColorStop(0, 'rgba(58,44,26,1)')
  tg.addColorStop(1, 'rgba(58,44,26,0)')
  ctx.fillStyle = tg
  ctx.beginPath()
  ctx.rect(-W * 0.14, -H * 0.42, W * 0.28, H * 0.3)
  ctx.fill()
  ctx.restore()
}

// ---------- cotton leaf (lobed palmate) ----------
function cottonLeafPath(): Path2D {
  const p = new Path2D()
  p.moveTo(0, -H * 0.34)
  p.bezierCurveTo(W * 0.1, -H * 0.36, W * 0.2, -H * 0.28, W * 0.24, -H * 0.18)
  p.bezierCurveTo(W * 0.34, -H * 0.2, W * 0.4, -H * 0.08, W * 0.36, H * 0.02)
  p.bezierCurveTo(W * 0.3, H * 0.14, W * 0.16, H * 0.22, 0, H * 0.3)
  p.bezierCurveTo(-W * 0.16, H * 0.22, -W * 0.3, H * 0.14, -W * 0.36, H * 0.02)
  p.bezierCurveTo(-W * 0.4, -H * 0.08, -W * 0.34, -H * 0.2, -W * 0.24, -H * 0.18)
  p.bezierCurveTo(-W * 0.2, -H * 0.28, -W * 0.1, -H * 0.36, 0, -H * 0.34)
  return p
}

// ---------- public renderer ----------
export function renderSample(spec: SampleSpec, maxDim = 640): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  const w = Math.min(maxDim, W)
  const h = Math.round((w / W) * H)
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const rnd = mulberry32(spec.seed)
  const scale = w / W

  ctx.save()
  ctx.scale(scale, scale)

  // backdrop tint varies per crop; rice gets shadowed background foliage.
  // Cotton gets a neutral sage-grey so nothing but the leaf drives the
  // colour classifiers (warm/soil tints read as yellow/brown lesions).
  const back: [number, number, number] =
    spec.crop === 'rice' ? [140, 132, 104] : spec.crop === 'cotton' ? [158, 168, 148] : [168, 182, 134]
  drawBackdrop(ctx, rnd, back, spec.crop === 'rice' ? 16 : 0, spec.crop === 'cotton' ? 4 : 7)

  ctx.translate(W / 2, H / 2)
  ctx.rotate(spec.crop === 'rice' ? -0.06 : -0.16)

  let leaf: Path2D
  let base: [number, number, number]
  if (spec.crop === 'rice') {
    leaf = riceLeafPath()
    base = [78, 120, 54] // blast-stressed blade — the dark wash on top does the rest
  } else if (spec.crop === 'cotton') {
    leaf = cottonLeafPath()
    base = [96, 110, 44] // olive — never green-dominant, even where wash alpha thins
  } else {
    leaf = tomatoLeafPath()
    base = [94, 148, 66]
  }

  // leaf body
  ctx.fillStyle = leafGradient(ctx, base)
  ctx.fill(leaf)
  // neutral olive outline (not bright green) — a green edge reads as
  // "healthy" to the classifier and corrupts stressed-leaf samples
  ctx.strokeStyle = 'rgba(52,46,30,0.55)'
  ctx.lineWidth = 2.2
  ctx.stroke(leaf)

  addFineTexture(ctx, leaf, rnd, 2600)
  addSheen(ctx, leaf, rnd)
  drawVeins(ctx, leaf, rnd, 'rgba(26,64,28,0.4)', 'rgba(22,58,26,0.55)')

  // condition-specific symptoms
  if (spec.conditionId === 'earlyBlight') drawBlight(ctx, leaf, rnd, 0.95)
  else if (spec.conditionId === 'leafBlast') drawBlast(ctx, leaf, rnd)
  else if (spec.conditionId === 'leafCurlVirus') drawCurl(ctx, leaf, rnd)
  // healthy sample: a couple of very faint natural flecks
  if (spec.conditionId === 'healthy') drawBlight(ctx, leaf, rnd, 0.12)

  ctx.restore()

  // soft vignette for the phone-photo look
  const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, h * 0.95)
  vg.addColorStop(0, 'rgba(0,0,0,0)')
  vg.addColorStop(1, 'rgba(12,24,14,0.32)')
  ctx.fillStyle = vg
  ctx.fillRect(0, 0, w, h)

  return canvas
}

// Backwards-compatible single sample (used by the landing page hero)
export function makeSampleLeaf(): HTMLCanvasElement {
  return renderSample(SAMPLES[0])
}
