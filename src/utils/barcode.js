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

// Code 128 set B (printable ASCII 32-126). Returns an array of booleans: true = black module.
export function code128Modules(text) {
  const s = String(text)
  if (!s.length || s.length > 40) throw new Error('bad length')
  const codes = [104] // start B
  let check = 104
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i) - 32
    if (c < 0 || c > 94) throw new Error('unsupported character')
    codes.push(c)
    check += c * (i + 1)
  }
  codes.push(check % 103, 106)
  const out = []
  codes.forEach((v) => {
    ;[...PATTERNS[v]].forEach((w, i) => { for (let k = 0; k < Number(w); k++) out.push(i % 2 === 0) })
  })
  return out
}

// Draws a product label: name, price, bars, readable code. width = dots (384 = 58 mm paper).
export function drawLabel(canvas, { name, priceText, code }, width = 384) {
  const mods = code128Modules(code)
  const quiet = 10
  const unit = Math.max(1, Math.floor((width - 24 - quiet * 2) / mods.length))
  const barsW = mods.length * unit
  const H = 150
  canvas.width = width
  canvas.height = H
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, width, H)
  ctx.fillStyle = '#000'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.font = '700 20px "Kantumruy Pro", system-ui, sans-serif'
  let label = name
  while (label.length > 1 && ctx.measureText(label).width > width - 24) label = label.slice(0, -1)
  ctx.fillText(label === name ? label : label + '…', width / 2, 8)
  ctx.font = '700 18px "Kantumruy Pro", system-ui, sans-serif'
  ctx.fillText(priceText, width / 2, 34)
  const x0 = Math.round((width - barsW) / 2)
  mods.forEach((on, i) => { if (on) ctx.fillRect(x0 + i * unit, 62, unit, 56) })
  ctx.font = '14px "Kantumruy Pro", system-ui, sans-serif'
  ctx.fillText(code, width / 2, 122)
}
