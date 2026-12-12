// Draws a bilingual (Khmer + English) invoice onto a <canvas>.
// Same drawing is used for the screen preview, PNG/PDF and the Bluetooth thermal printer.
import { formatUsd, formatRiel } from './money'

const PAD = 14
const FONT = '"Kantumruy Pro", "Noto Sans Khmer", "Khmer OS", system-ui, sans-serif'
const bi = (km, en) => `${km} / ${en}`

// Shop details printed at the top / bottom of the invoice.
export const shopInfo = (settings) => ({
  name: settings.shopName, address: settings.shopAddress, phone: settings.shopPhone, footer: settings.receiptFooter,
})

// Make sure the font is loaded before drawing (canvas does not wait for fonts by itself).
export async function loadReceiptFonts() {
  if (!document.fonts?.load) return
  await Promise.all(['400', '500', '700'].map((w) => document.fonts.load(`${w} 16px "Kantumruy Pro"`).catch(() => {})))
}

// Draws everything. W = paper width in dots (384 for 58 mm, 576 for 80 mm). Returns the height used.
function run(ctx, { sale, rate, shop }, W) {
  let y = PAD
  ctx.textBaseline = 'top'
  const font = (size, weight = 400) => (ctx.font = `${weight} ${size}px ${FONT}`)
  const gap = (size) => Math.round(size * 0.35) + 4

  const center = (text, size, weight = 400) => {
    font(size, weight)
    ctx.textAlign = 'center'
    wrap(text, W - PAD * 2).forEach((ln) => {
      ctx.fillText(ln, W / 2, y)
      y += size + gap(size)
    })
  }
  // Splits long text into lines that fit (Khmer has no spaces, so we cut by character when needed).
  function wrap(text, maxW) {
    const out = []
    let cur = ''
    for (const ch of String(text)) {
      if (ctx.measureText(cur + ch).width > maxW && cur) { out.push(cur); cur = ch } else cur += ch
    }
    if (cur || !out.length) out.push(cur)
    return out
  }
  const pair = (left, right, size = 14, weight = 400) => {
    font(size, weight)
    ctx.textAlign = 'right'
    ctx.fillText(right, W - PAD, y)
    const rw = ctx.measureText(right).width
    ctx.textAlign = 'left'
    wrap(left, W - PAD * 2 - rw - 10).forEach((ln, i) => {
      ctx.fillText(ln, PAD, y)
      if (i) y += size + gap(size)
    })
    y += size + gap(size)
  }
  const line = (dashed = true) => {
    ctx.strokeStyle = '#000'
    ctx.lineWidth = 1.2
    ctx.setLineDash(dashed ? [5, 3] : [])
    ctx.beginPath(); ctx.moveTo(PAD, y + 2); ctx.lineTo(W - PAD, y + 2); ctx.stroke()
    y += 10
  }

  // ----- header -----
  center(shop.name, 22, 700)
  if (shop.address) center(shop.address, 13)
  if (shop.phone) center(shop.phone, 13)
  y += 4
  line(false)
  center(bi('វិក្កយបត្រ', 'INVOICE'), 18, 700)
  if (sale.voided) center(bi('លុបចោល', 'VOID'), 22, 700)
  const d = new Date(sale.createdAt)
  pair(bi('លេខ', 'No.'), '#' + String(sale.id).padStart(5, '0'), 13, 500)
  pair(bi('កាលបរិច្ឆេទ', 'Date'), d.toLocaleDateString('en-GB') + ' ' + d.toTimeString().slice(0, 5), 13)
  if (sale.cashierName) pair(bi('អ្នកគិតលុយ', 'Cashier'), sale.cashierName, 13)
  line()

  // ----- items table -----
  pair(bi('មុខទំនិញ', 'Item'), bi('ទឹកប្រាក់', 'Amount'), 12, 700)
  sale.items.forEach((it) => {
    pair(it.name, formatUsd(it.priceCents * it.qty), 15, 600)
    pair(`   ${it.qty} × ${formatUsd(it.priceCents)}`, '', 12)
    if (it.discountCents) pair('   ' + bi('បញ្ចុះ', 'Discount'), '-' + formatUsd(it.discountCents), 12)
  })
  line()

  // ----- totals -----
  const qty = sale.items.reduce((n, i) => n + i.qty, 0)
  pair(bi('ចំនួនទំនិញ', 'Items'), String(qty), 13)
  if (sale.discountCents) {
    pair(bi('សរុបរង', 'Subtotal'), formatUsd(sale.grossCents), 14)
    pair(bi('បញ្ចុះតម្លៃ', 'Discount'), '-' + formatUsd(sale.discountCents), 14)
  }
  y += 2
  pair(bi('សរុប', 'TOTAL'), formatUsd(sale.totalCents), 20, 700)
  pair(bi('ជារៀល', 'In Riel'), formatRiel(sale.totalCents, rate), 15, 600)
  line()

  // ----- payment -----
  if (sale.method === 'khqr') {
    pair(bi('បង់តាម', 'Paid by'), 'KHQR', 14, 600)
  } else {
    pair(bi('ប្រាក់ទទួល', 'Cash received'), formatUsd(sale.cashCents), 14)
    pair(bi('ប្រាក់អាប់', 'Change'), formatUsd(sale.changeCents), 14, 600)
    pair('', formatRiel(sale.changeCents, rate), 13)
  }
  y += 2
  center(`1 USD = ${Number(rate).toLocaleString('en-US')} ៛`, 11)
  line(false)
  y += 2
  center(shop.footer || bi('អរគុណ', 'Thank you'), 14, 600)
  center('LurnLurn POS', 10)
  return y + PAD
}

// width: dots across (384 = 58 mm paper, 576 = 80 mm paper). scale 2 = sharper on screen, 1 = exact printer dots.
export function drawReceipt(canvas, data, { width = 384, scale = 2 } = {}) {
  // measure first (so the canvas is exactly tall enough), then draw for real
  const probe = document.createElement('canvas').getContext('2d')
  const height = run(probe, data, width)
  canvas.width = width * scale
  canvas.height = height * scale
  const ctx = canvas.getContext('2d')
  ctx.scale(scale, scale)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#000'
  run(ctx, data, width)
}
