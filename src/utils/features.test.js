import test from 'node:test'
import assert from 'node:assert/strict'
import { priceCart } from './pricing.js'
import { pointsEarned, maxRedeem } from './loyalty.js'
import { planRefund, refundedCents, refundValue } from './refund.js'
import { cleanOptions, applyChoices, parseChoices, choicesToText } from './options.js'
import { expiryState } from './expiry.js'
import { internalCode, ean13CheckDigit, code128Modules } from './barcode.js'
import { parseCsv, rowsToProducts } from './importCsv.js'
import { summarize, profit, paidBy, byHour, byCategory, byCashier, zReport, topProducts, dailyTotals } from './stats.js'
import { formatUsd, setKhmerDigits } from './money.js'
import zxing from '@zxing/library' // CommonJS package: use the default import
const { RGBLuminanceSource, BinaryBitmap, HybridBinarizer, MultiFormatReader, DecodeHintType, BarcodeFormat } = zxing

const lines = [{ priceCents: 100, qty: 3 }, { priceCents: 250, qty: 1 }] // $5.50

test('VAT modes and points redeem', () => {
  assert.equal(priceCart(lines, null).totalCents, 550)
  const add = priceCart(lines, null, { vatMode: 'add', vatPercent: 10 })
  assert.equal(add.vatCents, 55); assert.equal(add.totalCents, 605)
  const inc = priceCart(lines, null, { vatMode: 'included', vatPercent: 10 })
  assert.equal(inc.vatCents, 50); assert.equal(inc.totalCents, 550) // 550 * 10/110
  const pts = priceCart(lines, { type: 'percent', value: 10 }, { redeemCents: 100 })
  assert.equal(pts.billDiscountCents, 55); assert.equal(pts.redeemCents, 100); assert.equal(pts.totalCents, 395)
  assert.equal(priceCart(lines, null, { redeemCents: 99999 }).totalCents, 0) // never below zero
})
test('loyalty points', () => {
  assert.equal(pointsEarned(1234, 1), 12)
  assert.equal(pointsEarned(1234, 0), 0)
  assert.deepEqual(maxRedeem(250, 100, 1000), { points: 200, cents: 200 })
  assert.deepEqual(maxRedeem(5000, 100, 300), { points: 300, cents: 300 }) // capped by the bill
  assert.deepEqual(maxRedeem(99, 100, 1000), { points: 0, cents: 0 })
})
test('refunds', () => {
  const sale = { totalCents: 450, items: [{ priceCents: 100, qty: 3, discountCents: 0 }, { priceCents: 200, qty: 1, discountCents: 50 }] }
  // items net 300 + 150 = 450 -> factor 1
  assert.equal(refundValue(sale, 0, 1), 100)
  const plan = planRefund(sale, [{ index: 0, qty: 2 }, { index: 1, qty: 1 }])
  assert.equal(plan.cents, 350)
  assert.throws(() => planRefund(sale, [{ index: 0, qty: 4 }]))
  assert.throws(() => planRefund(sale, []))
  const after = { ...sale, refunds: [{ cents: 350, items: [{ index: 0, qty: 2 }, { index: 1, qty: 1 }] }] }
  assert.equal(refundedCents(after), 350)
  assert.throws(() => planRefund(after, [{ index: 0, qty: 2 }])) // only 1 left
  // bill discount / VAT scale the refund
  assert.equal(refundValue({ ...sale, totalCents: 405 }, 0, 3), 270)
})
test('options', () => {
  const g = cleanOptions([{ name: 'Size', required: true, choices: [{ label: 'M', priceCents: 0 }, { label: 'L', priceCents: 50 }] }, { name: '', choices: [] }])
  assert.equal(g.length, 1)
  assert.deepEqual(applyChoices(g, { Size: 'L' }), { suffix: 'L', extraCents: 50, key: 'Size=L' })
  assert.throws(() => applyChoices(g, {}))
})
test('option choices text', () => {
  const c = parseChoices('S, M=+0.25, L=+0.50, ,')
  assert.deepEqual(c, [{ label: 'S', priceCents: 0 }, { label: 'M', priceCents: 25 }, { label: 'L', priceCents: 50 }])
  assert.equal(choicesToText(c), 'S, M=+0.25, L=+0.50')
})
test('expiry', () => {
  const now = new Date(2026, 11, 12, 12).getTime()
  assert.equal(expiryState('2026-12-01', now).state, 'expired')
  assert.equal(expiryState('2026-12-20', now).state, 'soon')
  assert.equal(expiryState('2027-06-01', now).state, 'ok')
  assert.equal(expiryState('', now).state, 'none')
})
test('internal codes have valid EAN-13 check digit', () => {
  const c = internalCode(42)
  assert.equal(c.length, 13); assert.equal(c[0], '2')
  assert.equal(ean13CheckDigit(c.slice(0, 12)), c[12])
  assert.equal(ean13CheckDigit('400638133393'), '1') // known real EAN: 4006381333931
})
test('Code 128 bars really decode (ZXing)', () => {
  for (const code of ['2000000004217', 'ABC-123', 'Hello 9']) {
    const mods = code128Modules(code)
    const unit = 3, quiet = 30, rows = 40
    const w = mods.length * unit + quiet * 2
    const lum = new Uint8ClampedArray(w * rows).fill(255)
    for (let y = 0; y < rows; y++) mods.forEach((on, i) => { if (on) for (let k = 0; k < unit; k++) lum[y * w + quiet + i * unit + k] = 0 })
    const hints = new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.CODE_128]]])
    const reader = new MultiFormatReader(); reader.setHints(hints)
    const res = reader.decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(lum, w, rows))))
    assert.equal(res.getText(), code)
  }
  assert.throws(() => code128Modules('កខ'))
})
test('CSV parse and product import', () => {
  const csv = '﻿Name;Price;Cost;Stock;Barcode;Category\r\n"Tea, hot";1.50;0.80;10;111;Drinks\r\nCoffee;$2;;;;Drinks\r\nBad;abc;;;;\r\nDup;1;;;111;\r\n;1;;;;\r\nCake;3;1.2;x;;'
  const rows = parseCsv(csv)
  assert.equal(rows[1][0], 'Tea, hot')
  const r = rowsToProducts(rows, [])
  assert.equal(r.products.length, 2)
  assert.deepEqual(r.products[0], { name: 'Tea, hot', priceCents: 150, costCents: 80, stock: 10, barcode: '111', category: 'Drinks', supplier: '', expiresAt: '' })
  assert.equal(r.products[1].stock, null); assert.equal(r.products[1].costCents, undefined)
  assert.deepEqual(r.errors.map((e) => e.reason).sort(), ['name', 'price', 'stock'])
  assert.equal(r.skipped, 1) // duplicate barcode
  assert.equal(rowsToProducts(rows, [{ name: 'coffee' }]).skipped, 2) // existing name (any case) too
  assert.equal(rowsToProducts(parseCsv('foo,bar\n1,2'), []).errors[0].reason, 'header')
})
test('stats: payments, returns, profit, breakdowns', () => {
  const at = new Date(2026, 11, 12, 9, 30).getTime()
  const mk = (o) => ({ createdAt: at, method: 'cash', cashierName: 'A', items: [{ name: 'X', category: 'Food', priceCents: 100, qty: 2, costCents: 40 }], totalCents: 200, ...o })
  const sales = [
    mk({}),
    mk({ method: 'khqr', cashierName: 'B' }),
    mk({ method: 'credit', cashCents: 50, creditCents: 150 }),
    mk({ method: 'split', payments: [{ method: 'cash', cents: 120 }, { method: 'khqr', cents: 80 }] }),
    mk({ voided: true }),
    mk({ refunds: [{ cents: 100, items: [{ index: 0, qty: 1 }] }] }),
  ]
  const s = summarize(sales)
  assert.equal(s.bills, 5); assert.equal(s.totalCents, 900) // 200*4 + (200-100)
  assert.equal(s.creditCents, 150)
  assert.equal(s.khqrCents, 280)
  assert.equal(paidBy(sales[3]).khqr, 80)
  const p = profit(sales, [{ cents: 100 }])
  // cost: 2*40 for 4 full sales + 1*40 for the returned one = 360 ; revenue 900
  assert.deepEqual(p, { revenueCents: 900, costCents: 360, unknownCost: 0, expenseCents: 100, profitCents: 440 })
  assert.equal(byHour(sales)[9].bills, 5)
  assert.equal(byCategory(sales)[0].name, 'Food')
  assert.equal(byCashier(sales)[0].name, 'A')
  assert.equal(topProducts(sales)[0].qty, 9) // 2*4 + 1
  assert.equal(dailyTotals(sales, 1, new Date(2026, 11, 12, 20))[0].cents, 900)
  const z = zReport(sales, [{ cents: 100 }])
  assert.equal(z.voidedCount, 1); assert.equal(z.refundCents, 100); assert.equal(z.expenseCents, 100)
  // VAT is not the shop's revenue
  assert.equal(profit([mk({ totalCents: 220, vatCents: 20, vatMode: 'add' })]).revenueCents, 200)
  // unknown cost is reported
  assert.equal(profit([mk({ items: [{ name: 'Y', priceCents: 100, qty: 1 }], totalCents: 100 })]).unknownCost, 1)
})
test('Khmer digits switch', () => {
  setKhmerDigits(true)
  assert.equal(formatUsd(1250), '$១២.៥០')
  setKhmerDigits(false)
  assert.equal(formatUsd(1250), '$12.50')
})
