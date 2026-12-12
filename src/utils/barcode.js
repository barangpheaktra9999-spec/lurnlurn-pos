// Barcodes for product labels: make an in-store code, encode it as Code 128, draw a label.

// EAN-13 check digit for the first 12 digits.
export function ean13CheckDigit(d12) {
  let sum = 0
  for (let i = 0; i < 12; i++) sum += Number(d12[i]) * (i % 2 ? 3 : 1)
  return String((10 - (sum % 10)) % 10)
}

// An in-store code: starts with 2 (reserved for shops' own use), 11 digits from a running number, check digit.
// seed: any positive integer (e.g. the product id or a counter).
export function internalCode(seed) {
  const body = '2' + String(Math.abs(Math.floor(seed))).padStart(11, '0').slice(-11)
  return body + ean13CheckDigit(body)
}

// Code 128 bar/space widths for values 0..106 (last one is the stop pattern).
const PATTERNS = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
]

// Code 128. Starts in set C (two digits per symbol, much narrower) when the text begins with 4+ digits,
// then switches to set B for the rest. Returns an array of booleans: true = black module.
export function code128Modules(text) {
  const s = String(text)
  if (!s.length || s.length > 40) throw new Error('bad length')
  const lead = (s.match(/^\d+/) || [''])[0].length
  const pairs = lead >= 4 ? Math.floor(lead / 2) : 0
  const codes = []
  let i = 0
  if (pairs) {
    codes.push(105) // start C
    for (; i < pairs * 2; i += 2) codes.push(Number(s.slice(i, i + 2)))
    if (i < s.length) codes.push(100) // switch to set B
  } else codes.push(104) // start B
  for (; i < s.length; i++) {
    const c = s.charCodeAt(i) - 32
    if (c < 0 || c > 94) throw new Error('unsupported character')
    codes.push(c)
  }
  let check = codes[0]
  for (let k = 1; k < codes.length; k++) check += codes[k] * k
  codes.push(check % 103, 106)
  const out = []
  codes.forEach((v) => {
    ;[...PATTERNS[v]].forEach((w, k) => { for (let n = 0; n < Number(w); n++) out.push(k % 2 === 0) })
  })
  return out
}

// Sticker sizes in printer dots (203 dpi = 8 dots per mm). Width is capped to the paper width.
export const STICKER_SIZES = {
  '30x20': { w: 240, h: 160 },
  '40x30': { w: 320, h: 240 },
  '50x30': { w: 384, h: 240 },
  '58x40': { w: 384, h: 320 },
}

// One product sticker: name, price and a Code 128 barcode with its number, sized to fit w x h dots.
export function drawSticker(canvas, { name, priceText, code }, { w, h }) {
  const mods = code128Modules(code)
  const pad = Math.round(w * 0.04)
  const quiet = 10
  const unit = Math.max(1, Math.floor((w - pad * 2 - quiet * 2) / mods.length))
  const barsW = mods.length * unit
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#000'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  const FONT = '"Kantumruy Pro", "Noto Sans Khmer", system-ui, sans-serif'
  const nameSize = Math.round(h * 0.13)
  const priceSize = Math.round(h * 0.2)
  const codeSize = Math.round(h * 0.09)
  ctx.font = `700 ${nameSize}px ${FONT}`
  let label = name
  while (label.length > 1 && ctx.measureText(label).width > w - pad * 2) label = label.slice(0, -1)
  ctx.fillText(label === name ? label : label + '\u2026', w / 2, pad * 0.6)
  let y = pad * 0.6 + nameSize * 1.35
  ctx.font = `700 ${priceSize}px ${FONT}`
  ctx.fillText(priceText, w / 2, y)
  y += priceSize * 1.25
  const barsH = Math.max(20, h - y - codeSize * 1.5 - pad * 0.5)
  const x0 = Math.round((w - barsW) / 2)
  mods.forEach((on, i) => { if (on) ctx.fillRect(x0 + i * unit, y, unit, barsH) })
  ctx.font = `${codeSize}px ${FONT}`
  ctx.fillText(code, w / 2, y + barsH + 3)
}
