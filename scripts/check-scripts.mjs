// Script-purity check for i18n language files.
// Verifies each file uses its own script and no foreign letters leaked in.
import { readFileSync } from 'node:fs'

const files = {
  te: 'telugu',
  hi: 'devanagari',
  mr: 'devanagari',
  ta: 'tamil',
  kn: 'kannada',
  bn: 'bengali',
  en: null,
}

const scriptRe = {
  telugu: /[\u0C00-\u0C7F]/g,
  devanagari: /[\u0900-\u097F]/g,
  tamil: /[\u0B80-\u0BFF]/g,
  kannada: /[\u0C80-\u0CFF]/g,
  bengali: /[\u0980-\u09FF]/g,
  gujarati: /[\u0A80-\u0AFF]/g,
  gurmukhi: /[\u0A00-\u0A7F]/g,
  malayalam: /[\u0D00-\u0D7F]/g,
  oriya: /[\u0B00-\u0B7F]/g,
}

// Chars shared across Indic scripts that legitimately appear in any file
const shared = new Set([0x0964, 0x0965, 0x0970, 0x0971, 0x200c, 0x200d]) // । ॥ ॰ ॱ ZWNJ ZWJ

let failed = false
for (const [f, ownScript] of Object.entries(files)) {
  const content = readFileSync(`src/i18n/${f}.ts`, 'utf8')
  const bad = []
  content.split('\n').forEach((line, i) => {
    if (!line.includes("'")) return
    for (const [name, re] of Object.entries(scriptRe)) {
      if (name === ownScript) continue
      const matches = [...line.matchAll(re)]
      const real = matches.filter((m) => !shared.has(m[0].codePointAt(0)))
      if (real.length) {
        bad.push(`${i + 1}: ${name} (${real.length}x) -> ${line.trim().slice(0, 80)}`)
      }
    }
  })
  if (bad.length) {
    failed = true
    console.log(`${f}: CONTAMINATION\n  ${bad.slice(0, 15).join('\n  ')}${bad.length > 15 ? `\n  ... (+${bad.length - 15} more)` : ''}`)
  } else {
    console.log(`${f}: clean`)
  }
}

// extra.ts holds all 7 language blocks in one file — verify each block
// uses only its own script (plus English content which is allowed).
const extraSrc = readFileSync('src/i18n/extra.ts', 'utf8')
for (const [f, ownScript] of Object.entries(files)) {
  if (f === 'en') continue
  const segStart = extraSrc.indexOf(`${f}: {`)
  const segEnd = extraSrc.indexOf('},', segStart)
  if (segStart === -1) {
    failed = true
    console.log(`extra.ts: missing ${f} block`)
    continue
  }
  const seg = extraSrc.slice(segStart, segEnd)
  const bad = []
  seg.split('\n').forEach((line, i) => {
    if (!line.includes("'")) return
    for (const [name, re] of Object.entries(scriptRe)) {
      if (name === ownScript) continue
      const matches = [...line.matchAll(re)]
      const real = matches.filter((m) => !shared.has(m[0].codePointAt(0)))
      if (real.length) {
        bad.push(`${i + 1}: ${name} (${real.length}x) -> ${line.trim().slice(0, 80)}`)
      }
    }
  })
  if (bad.length) {
    failed = true
    console.log(`extra.ts/${f}: CONTAMINATION\n  ${bad.slice(0, 15).join('\n  ')}${bad.length > 15 ? `\n  ... (+${bad.length - 15} more)` : ''}`)
  } else {
    console.log(`extra.ts/${f}: clean`)
  }
}
process.exit(failed ? 1 : 0)
