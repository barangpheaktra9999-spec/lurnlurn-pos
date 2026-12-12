import test from 'node:test'
import assert from 'node:assert/strict'
import { discountCents, priceCart } from './pricing.js'

test('percent and amount discounts', () => {
  assert.equal(discountCents(1000, { type: 'percent', value: 10 }), 100)
  assert.equal(discountCents(1000, { type: 'amount', value: 250 }), 250)
  assert.equal(discountCents(1000, { type: 'amount', value: 5000 }), 1000) // never below zero
  assert.equal(discountCents(1000, null), 0)
})
test('cart: item discount then bill discount', () => {
  const lines = [
    { priceCents: 150, qty: 2, discount: { type: 'percent', value: 10 } }, // 300 - 30 = 270
    { priceCents: 100, qty: 1, discount: null }, // 100
  ]
  const r = priceCart(lines, { type: 'amount', value: 70 })
  assert.equal(r.grossCents, 400)
  assert.equal(r.subtotalCents, 370)
  assert.equal(r.billDiscountCents, 70)
  assert.equal(r.totalCents, 300)
  assert.equal(r.discountCents, 100)
})
