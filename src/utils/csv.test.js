import test from 'node:test'
import assert from 'node:assert/strict'
import { salesToCsv } from './csv.js'
import { validateBackup } from './backup.js'

test('csv escapes quotes, commas and formulas', () => {
  const csv = salesToCsv([{ id: 1, createdAt: new Date(2026, 11, 12, 9, 5).getTime(), totalCents: 250, cashierName: '=HYPERLINK("x")', items: [{ name: 'Tea, "iced"', qty: 2 }] }])
  const row = csv.split('\r\n')[1]
  assert.ok(row.includes('"\'=HYPERLINK(""x"")"'))
  assert.ok(row.includes('"Tea, ""iced"" x2"'))
  assert.ok(row.includes('2026-12-12,09:05'))
  assert.ok(csv.startsWith('﻿id,date'))
})
test('backup validation', () => {
  const good = { products: [{ name: 'A', priceCents: 100 }], sales: [{ createdAt: 1, totalCents: 100, items: [{ name: 'A', priceCents: 100, qty: 1 }] }] }
  assert.equal(validateBackup(good).products.length, 1)
  assert.throws(() => validateBackup(null))
  assert.throws(() => validateBackup({ products: [{ name: 'A', priceCents: 1.5 }], sales: [] }))
  assert.throws(() => validateBackup({ products: [{ name: 'A', priceCents: 1, image: 'http://evil' }], sales: [] }))
  assert.throws(() => validateBackup({ products: [], sales: [{ createdAt: 1, totalCents: 1, items: [{ name: 'x', priceCents: -1, qty: 1 }] }] }))
})
