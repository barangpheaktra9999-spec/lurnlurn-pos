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
// A formal invoice: brand band, invoice number badge, details card, clean ruled table,
// totals block, status stamp, signature lines.
function runPremium(ctx, { sale, rate, shop }, W, logo) {
  const { font, wrap } = tools(ctx, W)
  const PX = 28
  const R = W - PX // right edge of content
  ctx.textBaseline = 'top'
  const put = (text, x, y, { size = 14, weight = 400, color = C.ink, align = 'left' } = {}) => {
    font(size, weight)
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.fillText(text, x, y)
  }
  const lh = (size) => Math.round(size * 1.5)
  const hline = (y, color = C.line, width = 1, x1 = PX, x2 = R) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash([])
    ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke()
  }

  // ---------- brand band: logo tile on the left, shop details beside it
  const LOGO = 56
  const textX = PX + LOGO + 16
  const textW = W - textX - PX
  const nameLines = wrap(shop.name, textW, 22, 700)
  const addrLines = shop.address ? wrap(shop.address, textW, 12, 400) : []
  const contact = contactOf(shop)
  const textH = nameLines.length * lh(22) + addrLines.length * lh(12) + (contact ? lh(12) : 0)
  const bandH = 24 * 2 + Math.max(LOGO, textH)
  const g = ctx.createLinearGradient(0, 0, W, bandH)
  g.addColorStop(0, C.navy)
  g.addColorStop(1, C.navy2)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, bandH)
  ctx.fillStyle = C.gold
  ctx.fillRect(0, bandH, W, 4)
  const bandMid = bandH / 2
  rr(ctx, PX, bandMid - LOGO / 2, LOGO, LOGO, 14)
  ctx.fillStyle = '#ffffff14'
  ctx.fill()
  if (logo) ctx.drawImage(logo, PX + 7, bandMid - LOGO / 2 + 7, LOGO - 14, LOGO - 14)
  let ty = bandMid - textH / 2
  nameLines.forEach((l) => { put(l, textX, ty, { size: 22, weight: 700, color: '#fff' }); ty += lh(22) })
  addrLines.forEach((l) => { put(l, textX, ty, { size: 12, color: '#b9c6ea' }); ty += lh(12) })
  if (contact) put(contact, textX, ty, { size: 12, color: C.gold, weight: 600 })

  // ---------- title row: INVOICE + number badge
  let y = bandH + 4 + 24
  put(bi('វិក្កយបត្រ', 'INVOICE'), PX, y + 2, { size: 22, weight: 700, color: C.navy })
  const no = invoiceNo(sale)
  font(15, 700)
  const bw = ctx.measureText(no).width + 28
  rr(ctx, R - bw, y, bw, 36, 18)
  ctx.fillStyle = C.navy
  ctx.fill()
  put(no, R - bw / 2, y + 8, { size: 15, weight: 700, color: C.gold, align: 'center' })
  y += 36 + 16

  // ---------- details card
  const d = new Date(sale.createdAt)
  const pay = { khqr: 'KHQR', split: bi('បែងចែក', 'Split'), credit: bi('ជំពាក់', 'Credit') }[sale.method] || bi('សាច់ប្រាក់', 'Cash')
  const meta = [
    [bi('កាលបរិច្ឆេទ', 'Date'), d.toLocaleDateString('en-GB') + '  ' + d.toTimeString().slice(0, 5)],
    [bi('ការបង់ប្រាក់', 'Payment'), pay],
    [bi('អ្នកគិតលុយ', 'Cashier'), sale.cashierName || '-'],
    [bi('អតិថិជន', 'Customer'), sale.customerName || bi('អតិថិជនទូទៅ', 'Walk-in')],
  ]
  const cardW = W - PX * 2
  const colW = cardW / 2
  const rowH = 54
  const cardH = rowH * 2 + 8
  rr(ctx, PX, y, cardW, cardH, 14)
  ctx.fillStyle = C.zebra
  ctx.fill()
  ctx.strokeStyle = C.line
  ctx.lineWidth = 1
  ctx.stroke()
  meta.forEach(([label, value], i) => {
    const x = PX + 16 + colW * (i % 2)
    const my = y + 10 + rowH * Math.floor(i / 2)
    put(label, x, my, { size: 11, color: C.muted })
    put(wrap(value, colW - 24, 14, 600)[0], x, my + 20, { size: 14, weight: 600, color: C.navy })
  })
  y += cardH + 22

  // ---------- items table
  const amountR = R - 4
  const priceR = amountR - 104
  const qtyC = priceR - 84
  const noX = PX + 4
  const nameX = PX + 34
  const nameW = qtyC - 30 - nameX
  const head = (km, en, x, align, color = C.navy) => {
    put(km, x, y, { size: 11, weight: 600, color: C.muted, align })
    put(en, x, y + 16, { size: 12, weight: 700, color, align })
  }
  head('ល.រ', '#', noX, 'left')
  head('មុខទំនិញ', 'Item', nameX, 'left')
  head('ចំនួន', 'Qty', qtyC, 'center')
  head('តម្លៃ', 'Price', priceR, 'right')
  head('ទឹកប្រាក់', 'Amount', amountR, 'right')
  y += 40
  hline(y, C.navy, 2)
  y += 2

  sale.items.forEach((it, i) => {
    const lines = wrap(it.name, nameW, 15, 600)
    const extra = it.discountCents ? lh(12) : 0
    const h = lines.length * lh(15) + extra + 16
    const ry = y + 8
    put(String(i + 1), noX, ry + 1, { size: 13, color: C.muted })
    lines.forEach((l, k) => put(l, nameX, ry + k * lh(15), { size: 15, weight: 600 }))
    put(String(it.qty), qtyC, ry, { size: 15, align: 'center' })
    put(formatUsd(it.priceCents), priceR, ry + 1, { size: 14, color: C.muted, align: 'right' })
    put(formatUsd(it.priceCents * it.qty), amountR, ry, { size: 15, weight: 700, align: 'right' })
    if (it.discountCents) {
      put(bi('បញ្ចុះ', 'Discount'), nameX, ry + lines.length * lh(15), { size: 12, color: C.red })
      put('-' + formatUsd(it.discountCents), amountR, ry + lines.length * lh(15), { size: 12, color: C.red, align: 'right' })
    }
    y += h
    hline(y, C.line)
  })
  y += 16

  // ---------- totals (right) + status stamp (left)
  const totalsTop = y
  const bx = W / 2 - 6
  const row = (label, value, opts = {}) => {
    put(label, bx, y, { size: 13, color: C.muted })
    put(value, amountR, y, { size: 14, weight: 600, align: 'right', ...opts })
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
  // TOTAL panel
  const panelH = 84
  rr(ctx, bx - 14, y, R - bx + 14, panelH, 14)
  ctx.fillStyle = C.navy
  ctx.fill()
  ctx.fillStyle = C.gold
  rr(ctx, bx - 14, y + 14, 4, panelH - 28, 2)
  ctx.fill()
  put(bi('សរុប', 'TOTAL'), bx, y + 14, { size: 12, weight: 700, color: C.gold })
  put(formatUsd(sale.totalCents), amountR - 10, y + 8, { size: 32, weight: 700, color: '#fff', align: 'right' })
  put(formatRiel(sale.totalCents, rate), amountR - 10, y + 52, { size: 16, weight: 600, color: C.gold, align: 'right' })
  y += panelH + 12

  if (sale.method === 'cash') {
    row(bi('ប្រាក់ទទួល', 'Cash received'), formatUsd(sale.cashCents))
    row(bi('ប្រាក់អាប់', 'Change'), formatUsd(sale.changeCents), { color: C.navy2, weight: 700 })
    put(formatRiel(sale.changeCents, rate), amountR, y - 2, { size: 12, color: C.muted, align: 'right' })
    y += lh(12)
  }
  // customer is already in the details card, so skip it here
  payRows(sale).filter(([l]) => !l.startsWith('អតិថិជន')).forEach(([l, v, c]) => row(l, v, c === 'red' ? { color: C.red } : c === 'green' ? { color: C.green } : {}))

  // stamp: PAID (green) / CREDIT (amber) / VOID (red), left of the totals
  const onCredit = sale.method === 'credit' && (sale.creditCents || 0) - (sale.creditRefunded || 0) > 0
  const stampText = sale.voided ? bi('លុបចោល', 'VOID') : onCredit ? bi('ជំពាក់', 'CREDIT') : bi('បានបង់', 'PAID')
  const stampColor = sale.voided ? C.red : onCredit ? '#c77700' : C.green
  ctx.save()
  ctx.translate(PX + (bx - 14 - PX) / 2, totalsTop + (y - totalsTop) / 2)
  ctx.rotate(-0.18)
  font(22, 700)
  const sw = Math.min(ctx.measureText(stampText).width + 32, bx - 14 - PX - 6)
  ctx.globalAlpha = 0.8
  ctx.lineWidth = 3
  ctx.strokeStyle = stampColor
  rr(ctx, -sw / 2, -22, sw, 44, 10)
  ctx.stroke()
  ctx.fillStyle = stampColor
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(stampText, 0, 1, sw - 14)
  ctx.restore()
  ctx.textBaseline = 'top'

  // ---------- signature lines
  y += 34
  const sigW = (W - PX * 2 - 40) / 2
  ;[[PX, bi('អ្នកលក់', 'Seller')], [PX + sigW + 40, bi('អ្នកទិញ', 'Customer')]].forEach(([x, label]) => {
    hline(y, C.muted, 1, x, x + sigW)
    put(label, x + sigW / 2, y + 6, { size: 11, color: C.muted, align: 'center' })
  })
  y += 6 + lh(11) + 14

  // ---------- footer
  hline(y, C.gold, 1.5)
  y += 16
  wrap(shop.footer || bi('អរគុណ សូមអញ្ជើញមកម្តងទៀត', 'Thank you, please come again'), W - PX * 2, 15, 600).forEach((l) => {
    put(l, W / 2, y, { size: 15, weight: 600, color: C.navy, align: 'center' }); y += lh(15)
  })
  y += 2
  put(`1 USD = ${Number(rate).toLocaleString('en-US')} ៛`, W / 2, y, { size: 11, color: C.muted, align: 'center' })
  y += lh(11) + 12
  ctx.fillStyle = C.navy
  ctx.fillRect(0, y, W, 30)
  put('LurnLurn POS', W / 2, y + 7, { size: 11, weight: 600, color: C.gold, align: 'center' })
  return y + 30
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
