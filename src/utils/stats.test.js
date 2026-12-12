import test from 'node:test'
import assert from 'node:assert/strict'
import { dailyTotals } from './stats.js'

test('groups sales by day', () => {
  const now = new Date(2026, 11, 12, 15, 0)
  const sales = [
    { createdAt: new Date(2026, 11, 12, 9).getTime(), totalCents: 100 },
    { createdAt: new Date(2026, 11, 12, 10).getTime(), totalCents: 50 },
    { createdAt: new Date(2026, 11, 10, 10).getTime(), totalCents: 200 },
  ]
  const r = dailyTotals(sales, 7, now)
  assert.equal(r.length, 7)
  assert.equal(r[6].cents, 150)
  assert.equal(r[4].cents, 200)
})

import { topProducts, summarize, vsYesterday } from './stats.js'
test('top products, summary, trend', () => {
  const now = new Date(2026, 11, 12, 15, 0)
  const sales = [
    { createdAt: new Date(2026, 11, 12, 9).getTime(), totalCents: 300, method: 'cash', items: [{ name: 'A', priceCents: 100, qty: 2 }, { name: 'B', priceCents: 100, qty: 1 }] },
    { createdAt: new Date(2026, 11, 12, 10).getTime(), totalCents: 100, method: 'khqr', items: [{ name: 'A', priceCents: 100, qty: 1 }] },
    { createdAt: new Date(2026, 11, 11, 10).getTime(), totalCents: 200, method: 'cash', items: [{ name: 'B', priceCents: 100, qty: 2 }] },
  ]
  assert.equal(topProducts(sales)[0].name, 'A')
  assert.equal(topProducts(sales)[0].qty, 3)
  const s = summarize(sales.slice(0, 2))
  assert.equal(s.avgCents, 200); assert.equal(s.khqrCents, 100); assert.equal(s.items, 4)
  assert.equal(vsYesterday(sales, now).pct, 100)
})

test('voided sales are ignored', () => {
  const now = new Date(2026, 11, 12, 15, 0)
  const at = new Date(2026, 11, 12, 9).getTime()
  const sales = [
    { createdAt: at, totalCents: 300, method: 'cash', items: [{ name: 'A', priceCents: 100, qty: 3 }] },
    { createdAt: at, totalCents: 900, method: 'cash', voided: true, items: [{ name: 'B', priceCents: 300, qty: 3 }] },
  ]
  assert.equal(summarize(sales).totalCents, 300)
  assert.equal(summarize(sales).bills, 1)
  assert.equal(topProducts(sales).length, 1)
  assert.equal(dailyTotals(sales, 7, now)[6].cents, 300)
})
