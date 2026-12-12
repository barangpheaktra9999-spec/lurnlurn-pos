// Draws a bilingual (Khmer + English) invoice onto a <canvas>.
//  variant 'premium' = full colour (navy + gold) for the screen, Share and Download
//  variant 'thermal' = pure black & white for the Bluetooth receipt printer
import { formatUsd, formatRiel } from './money'

const FONT = '"Kantumruy Pro", "Noto Sans Khmer", "Khmer OS", system-ui, sans-serif'
const bi = (km, en) => `${km} / ${en}`

const C = { navy: '#0b1b45', navy2: '#15307a', gold: '#d4af37', ink: '#0f1730', muted: '#6b7694', zebra: '#f3f6fc', line: '#dde4f2', green: '#1c8f5a', red: '#c0303f' }

// Shop details printed on the invoice.
export const shopInfo = (settings) => ({
  name: settings.shopName, address: settings.shopAddress, phone: settings.shopPhone, footer: settings.receiptFooter,
  vatNumber: settings.vatNumber || '',
})

const contactOf = (shop) => [shop.phone, shop.vatNumber && 'VAT ' + shop.vatNumber].filter(Boolean).join('  ·  ')

// Sequential invoice number: INV-00012 (it is the sale id, so it never repeats and never skips by itself).
export const invoiceNo = (sale) => 'INV-' + String(sale.id).padStart(5, '0')

// Extra lines under the discount: loyalty points and VAT.
function extraTotals(sale) {
  const out = []
  if (sale.redeemCents) out.push([bi('ពិន្ទុ', 'Points'), '-' + formatUsd(sale.redeemCents), 'red'])
  if (sale.vatMode && sale.vatMode !== 'off') {
    out.push([`VAT ${sale.vatPercent}%${sale.vatMode === 'included' ? ' ' + bi('រួមហើយ', 'incl.') : ''}`, formatUsd(sale.vatCents || 0)])
  }
  return out
}

// How the bill was paid (for every method except plain cash, which shows received + change).
function payRows(sale) {
  const out = []
  if (sale.customerName) out.push([bi('អតិថិជន', 'Customer'), sale.customerName])
  if (sale.method === 'khqr') out.push([bi('បង់តាម', 'Paid by'), 'KHQR', 'green'])
  else if (sale.method === 'split') {
    ;(sale.payments || []).forEach((p) => out.push([p.method === 'khqr' ? 'KHQR' : bi('សាច់ប្រាក់', 'Cash'), formatUsd(p.cents)]))
    if (sale.changeCents > 0) out.push([bi('ប្រាក់អាប់', 'Change'), formatUsd(sale.changeCents)])
  } else if (sale.method === 'credit') {
    if (sale.cashCents) out.push([bi('បានបង់', 'Paid now'), formatUsd(sale.cashCents)])
    out.push([bi('ជំពាក់', 'On credit'), formatUsd(sale.creditCents || 0), 'red'])
  }
  const back = (sale.refunds || []).reduce((n, r) => n + r.cents, 0)
  if (back) out.push([bi('សងប្រាក់វិញ', 'Refunded'), '-' + formatUsd(back), 'red'])
  if (sale.pointsEarned) out.push([bi('ពិន្ទុទទួលបាន', 'Points earned'), '+' + sale.pointsEarned])
  return out
}

let logoImg = null
// Loads fonts and the logo (canvas does not wait for them by itself). Returns the logo image or null.
export async function loadReceiptFonts() {
  if (document.fonts?.load) {
    await Promise.all(['400', '500', '600', '700'].map((w) => document.fonts.load(`${w} 16px "Kantumruy Pro"`).catch(() => {})))
  }
  if (!logoImg) {
    logoImg = await new Promise((resolve) => {
      const i = new Image()
      i.onload = () => resolve(i)
      i.onerror = () => resolve(null)
      i.src = '/logo.png'
    })
  }
  return logoImg
}

// Rounded rectangle path (works in every WebView).
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

// The gold logo turned solid black (a printer can only print black).
function blackLogo(logo, size) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const x = c.getContext('2d')
  x.drawImage(logo, 0, 0, size, size)
  x.globalCompositeOperation = 'source-in'
  x.fillStyle = '#000'
  x.fillRect(0, 0, size, size)
  return c
}

// Text helpers shared by both designs.
function tools(ctx, W) {
  const font = (size, weight = 400) => (ctx.font = `${weight} ${size}px ${FONT}`)
  // Cut long text into lines that fit (Khmer has no spaces, so we cut by character when needed).
  const wrap = (text, maxW, size, weight) => {
    font(size, weight)
    const out = []
    let cur = ''
    for (const ch of String(text)) {
      if (ctx.measureText(cur + ch).width > maxW && cur) { out.push(cur); cur = ch } else cur += ch
    }
    if (cur || !out.length) out.push(cur)
    return out
  }
  return { font, wrap, W }
}

// ===================================================================== premium (colour)
function runPremium(ctx, { sale, rate, shop }, W, logo) {
  const { font, wrap } = tools(ctx, W)
  const PX = 30
  ctx.textBaseline = 'top'
  const put = (text, x, y, { size = 14, weight = 400, color = C.ink, align = 'left' } = {}) => {
    font(size, weight)
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.fillText(text, x, y)
  }
  const lh = (size) => Math.round(size * 1.5)

  // ---------- header band (height depends on how many address lines there are)
  const addrLines = shop.address ? wrap(shop.address, W - PX * 2, 13, 400) : []
  const nameLines = wrap(shop.name, W - PX * 2, 28, 700)
  const bandH = 26 + 62 + 10 + nameLines.length * lh(28) + addrLines.length * lh(13) + (contactOf(shop) ? lh(13) : 0) + 24
  const g = ctx.createLinearGradient(0, 0, W, bandH)
  g.addColorStop(0, C.navy)
  g.addColorStop(1, C.navy2)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, bandH)
  ctx.fillStyle = C.gold
  ctx.fillRect(0, bandH, W, 5)

  let y = 26
  if (logo) { ctx.drawImage(logo, W / 2 - 31, y, 62, 62) }
  y += 62 + 10
  nameLines.forEach((l) => { put(l, W / 2, y, { size: 28, weight: 700, color: '#fff', align: 'center' }); y += lh(28) })
  addrLines.forEach((l) => { put(l, W / 2, y, { size: 13, color: '#b9c6ea', align: 'center' }); y += lh(13) })
  if (contactOf(shop)) { put(contactOf(shop), W / 2, y, { size: 13, color: C.gold, weight: 600, align: 'center' }); y += lh(13) }
  y = bandH + 5 + 26

  // ---------- title + invoice number
  put(bi('វិក្កយបត្រ', 'INVOICE'), PX, y, { size: 24, weight: 700, color: C.navy })
  put(invoiceNo(sale), W - PX, y, { size: 24, weight: 700, color: C.gold, align: 'right' })
  y += lh(24) + 8

  // ---------- meta: date / cashier / payment
  const d = new Date(sale.createdAt)
  const pay = { khqr: 'KHQR', split: bi('បែងចែក', 'Split'), credit: bi('ជំពាក់', 'Credit') }[sale.method] || bi('សាច់ប្រាក់', 'Cash')
  const meta = [
    [bi('កាលបរិច្ឆេទ', 'Date'), d.toLocaleDateString('en-GB') + '  ' + d.toTimeString().slice(0, 5)],
    [bi('អ្នកគិតលុយ', 'Cashier'), sale.cashierName || '-'],
    [bi('ការបង់ប្រាក់', 'Payment'), pay],
  ]
  const colW = (W - PX * 2) / 3
  meta.forEach(([label, value], i) => {
    const x = PX + colW * i
    put(label, x, y, { size: 11, color: C.muted })
    wrap(value, colW - 10, 14, 600).slice(0, 2).forEach((l, k) => put(l, x, y + 18 + k * 20, { size: 14, weight: 600 }))
  })
  y += 18 + 20 + 14

  // ---------- items table
  const amountR = W - PX - 12
  const priceR = amountR - 120
  const qtyC = priceR - 96
  const nameX = PX + 12
  const nameW = qtyC - 34 - nameX
  rr(ctx, PX, y, W - PX * 2, 48, 10)
  ctx.fillStyle = C.navy
  ctx.fill()
  const hy = y + 6
  const head = (km, en, x, align, color = '#fff') => {
    put(km, x, hy, { size: 11, weight: 600, color, align })
    put(en, x, hy + 18, { size: 12, weight: 700, color, align })
  }
  head('មុខទំនិញ', 'Item', nameX, 'left')
  head('ចំនួន', 'Qty', qtyC, 'center')
  head('តម្លៃ', 'Price', priceR, 'right')
  head('ទឹកប្រាក់', 'Amount', amountR, 'right', C.gold)
  y += 48 + 4

  sale.items.forEach((it, i) => {
    const lines = wrap(it.name, nameW, 15, 600)
    const extra = it.discountCents ? lh(12) : 0
    const h = lines.length * lh(15) + extra + 14
    if (i % 2 === 0) { rr(ctx, PX, y, W - PX * 2, h, 8); ctx.fillStyle = C.zebra; ctx.fill() }
    lines.forEach((l, k) => put(l, nameX, y + 7 + k * lh(15), { size: 15, weight: 600 }))
    put(String(it.qty), qtyC, y + 7, { size: 15, align: 'center' })
    put(formatUsd(it.priceCents), priceR, y + 7, { size: 14, color: C.muted, align: 'right' })
    put(formatUsd(it.priceCents * it.qty), amountR, y + 7, { size: 15, weight: 700, align: 'right' })
    if (it.discountCents) {
      put(bi('បញ្ចុះ', 'Discount'), nameX, y + 7 + lines.length * lh(15), { size: 12, color: C.red })
      put('-' + formatUsd(it.discountCents), amountR, y + 7 + lines.length * lh(15), { size: 12, color: C.red, align: 'right' })
    }
    y += h
  })
  y += 14

  // ---------- totals (right) + stamp (left)
  const totalsTop = y
  const bx = W / 2 - 4
  const row = (label, value, opts = {}) => {
    put(label, bx, y, { size: 13, color: C.muted })
    put(value, W - PX - 12, y, { size: 14, weight: 600, align: 'right', ...opts })
    y += lh(14)
  }
  const qty = sale.items.reduce((n, i) => n + i.qty, 0)
  row(bi('ចំនួនទំនិញ', 'Items'), String(qty))
  if (sale.discountCents) {
    row(bi('សរុបរង', 'Subtotal'), formatUsd(sale.grossCents))
    row(bi('បញ្ចុះតម្លៃ', 'Discount'), '-' + formatUsd(sale.discountCents), { color: C.red })
  }
  extraTotals(sale).forEach(([l, v, c]) => row(l, v, c === 'red' ? { color: C.red } : {}))
  y += 6
  // gold-on-navy TOTAL panel
  rr(ctx, bx - 12, y, W - PX - bx + 12, 92, 16)
  ctx.fillStyle = C.navy
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = C.gold
  ctx.stroke()
  put(bi('សរុប', 'TOTAL'), bx, y + 14, { size: 13, weight: 700, color: C.gold })
  put(formatUsd(sale.totalCents), W - PX - 12, y + 8, { size: 34, weight: 700, color: '#fff', align: 'right' })
  put(formatRiel(sale.totalCents, rate), W - PX - 12, y + 58, { size: 17, weight: 600, color: C.gold, align: 'right' })
  y += 92 + 12

  if (sale.method === 'cash') {
    row(bi('ប្រាក់ទទួល', 'Cash received'), formatUsd(sale.cashCents))
    row(bi('ប្រាក់អាប់', 'Change'), formatUsd(sale.changeCents), { color: C.navy2, weight: 700 })
    put(formatRiel(sale.changeCents, rate), W - PX - 12, y - 2, { size: 12, color: C.muted, align: 'right' })
    y += lh(12)
  }
  payRows(sale).forEach(([l, v, c]) => row(l, v, c === 'red' ? { color: C.red } : c === 'green' ? { color: C.green } : {}))

  // stamp: PAID (green) or VOID (red), slightly rotated, in the empty space left of the totals
  const onCredit = sale.method === 'credit' && (sale.creditCents || 0) - (sale.creditRefunded || 0) > 0
  const stampText = sale.voided ? bi('លុបចោល', 'VOID') : onCredit ? bi('ជំពាក់', 'CREDIT') : bi('បានបង់', 'PAID')
  const stampColor = sale.voided ? C.red : onCredit ? '#c77700' : C.green
  ctx.save()
  ctx.translate(PX + (bx - PX) / 2 - 6, totalsTop + (y - totalsTop) / 2)
  ctx.rotate(-0.2)
  font(24, 700)
  const sw = Math.min(ctx.measureText(stampText).width + 36, bx - PX - 10)
  ctx.globalAlpha = 0.85
  ctx.lineWidth = 3
  ctx.strokeStyle = stampColor
  rr(ctx, -sw / 2, -24, sw, 48, 10)
  ctx.stroke()
  ctx.fillStyle = stampColor
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(stampText, 0, 1, sw - 16)
  ctx.restore()
  ctx.textBaseline = 'top'

  // ---------- footer
  y += 14
  ctx.strokeStyle = C.gold
  ctx.lineWidth = 1.5
  ctx.setLineDash([2, 5])
  ctx.beginPath(); ctx.moveTo(PX, y); ctx.lineTo(W - PX, y); ctx.stroke()
  ctx.setLineDash([])
  y += 16
  wrap(shop.footer || bi('អរគុណ សូមអញ្ជើញមកម្តងទៀត', 'Thank you, please come again'), W - PX * 2, 16, 600).forEach((l) => {
    put(l, W / 2, y, { size: 16, weight: 600, color: C.navy, align: 'center' }); y += lh(16)
  })
  y += 4
  put(`1 USD = ${Number(rate).toLocaleString('en-US')} ៛`, W / 2, y, { size: 11, color: C.muted, align: 'center' })
  y += lh(11) + 10
  ctx.fillStyle = C.navy
  ctx.fillRect(0, y, W, 34)
  put('LurnLurn POS', W / 2, y + 8, { size: 12, weight: 600, color: C.gold, align: 'center' })
  return y + 34
}

// ===================================================================== thermal (black & white)
function runThermal(ctx, { sale, rate, shop }, W, logo) {
  const PAD = 14
  const { font, wrap } = tools(ctx, W)
  let y = PAD
  ctx.textBaseline = 'top'
  const gap = (size) => Math.round(size * 0.35) + 4
  const center = (text, size, weight = 400) => {
    font(size, weight)
    ctx.textAlign = 'center'
    wrap(text, W - PAD * 2, size, weight).forEach((ln) => { ctx.fillText(ln, W / 2, y); y += size + gap(size) })
  }
  const pair = (left, right, size = 14, weight = 400) => {
    font(size, weight)
    ctx.textAlign = 'right'
    ctx.fillText(right, W - PAD, y)
    const rw = ctx.measureText(right).width
    ctx.textAlign = 'left'
    wrap(left, W - PAD * 2 - rw - 10, size, weight).forEach((ln, i) => {
      if (i) y += size + gap(size) // move down BEFORE drawing the 2nd, 3rd... line
      ctx.fillText(ln, PAD, y)
    })
    y += size + gap(size)
  }
  const line = (dashed = true, width = 1.2) => {
    ctx.strokeStyle = '#000'
    ctx.lineWidth = width
    ctx.setLineDash(dashed ? [5, 3] : [])
    ctx.beginPath(); ctx.moveTo(PAD, y + 2); ctx.lineTo(W - PAD, y + 2); ctx.stroke()
    ctx.setLineDash([])
    y += 10
  }

  if (logo) {
    const s = 56
    ctx.drawImage(blackLogo(logo, s), W / 2 - s / 2, y, s, s)
    y += s + 8
  }
  ctx.fillStyle = '#000'
  center(shop.name, 22, 700)
  if (shop.address) center(shop.address, 13)
  if (contactOf(shop)) center(contactOf(shop), 13)
  y += 2
  line(false, 3)
  line(false, 1)
  center(bi('វិក្កយបត្រ', 'INVOICE'), 18, 700)
  if (sale.voided) center('*** ' + bi('លុបចោល', 'VOID') + ' ***', 20, 700)
  const d = new Date(sale.createdAt)
  pair(bi('លេខ', 'No.'), invoiceNo(sale), 13, 500)
  pair(bi('កាលបរិច្ឆេទ', 'Date'), d.toLocaleDateString('en-GB') + ' ' + d.toTimeString().slice(0, 5), 13)
  if (sale.cashierName) pair(bi('អ្នកគិតលុយ', 'Cashier'), sale.cashierName, 13)
  line()

  pair(bi('មុខទំនិញ', 'Item'), bi('ទឹកប្រាក់', 'Amount'), 12, 700)
  sale.items.forEach((it) => {
    pair(it.name, formatUsd(it.priceCents * it.qty), 15, 600)
    pair(`   ${it.qty} × ${formatUsd(it.priceCents)}`, '', 12)
    if (it.discountCents) pair('   ' + bi('បញ្ចុះ', 'Discount'), '-' + formatUsd(it.discountCents), 12)
  })
  line()

  const qty = sale.items.reduce((n, i) => n + i.qty, 0)
  pair(bi('ចំនួនទំនិញ', 'Items'), String(qty), 13)
  if (sale.discountCents) {
    pair(bi('សរុបរង', 'Subtotal'), formatUsd(sale.grossCents), 14)
    pair(bi('បញ្ចុះតម្លៃ', 'Discount'), '-' + formatUsd(sale.discountCents), 14)
  }
  extraTotals(sale).forEach(([l, v]) => pair(l, v, 14))
  y += 4
  // boxed TOTAL
  const boxTop = y
  y += 8
  pair(bi('សរុប', 'TOTAL'), formatUsd(sale.totalCents), 22, 700)
  pair(bi('ជារៀល', 'In Riel'), formatRiel(sale.totalCents, rate), 15, 600)
  y += 2
  ctx.strokeStyle = '#000'
  ctx.lineWidth = 2.5
  ctx.setLineDash([])
  ctx.strokeRect(PAD - 4, boxTop, W - PAD * 2 + 8, y - boxTop)
  y += 10

  if (sale.method === 'cash') {
    pair(bi('ប្រាក់ទទួល', 'Cash received'), formatUsd(sale.cashCents), 14)
    pair(bi('ប្រាក់អាប់', 'Change'), formatUsd(sale.changeCents), 14, 700)
    pair('', formatRiel(sale.changeCents, rate), 13)
  }
  payRows(sale).forEach(([l, v]) => pair(l, v, 14, 600))
  if (!sale.voided) center('*** ' + (sale.method === 'credit' && (sale.creditCents || 0) - (sale.creditRefunded || 0) > 0 ? bi('ជំពាក់', 'CREDIT') : bi('បានបង់', 'PAID')) + ' ***', 16, 700)
  y += 2
  center(`1 USD = ${Number(rate).toLocaleString('en-US')} ៛`, 11)
  line(false, 1)
  line(false, 3)
  y += 2
  center(shop.footer || bi('អរគុណ', 'Thank you'), 14, 600)
  center('LurnLurn POS', 10)
  return y + PAD
}

// width in dots (thermal: 384 = 58 mm, 576 = 80 mm). scale 2 = sharper on screen, 1 = exact printer dots.
export function drawReceipt(canvas, data, { width = 384, scale = 2, variant = 'thermal', logo = logoImg } = {}) {
  const run = variant === 'premium' ? runPremium : runThermal
  // measure first (so the canvas is exactly tall enough), then draw for real
  const probe = document.createElement('canvas').getContext('2d')
  const height = Math.ceil(run(probe, data, width, logo))
  canvas.width = width * scale
  canvas.height = height * scale
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#000'
  run(ctx, data, width, logo)
  if (variant === 'premium') { // thin outer frame
    ctx.strokeStyle = C.line
    ctx.lineWidth = 1
    ctx.strokeRect(0.5, 0.5, width - 1, height - 1)
  }
}
