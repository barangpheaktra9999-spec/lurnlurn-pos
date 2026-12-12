// Run with: npm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { formatUsd, centsToRiel, parseCents, centsToInput } from './money.js'

test('formatUsd', () => assert.equal(formatUsd(150), '$1.50'))
test('riel rounds to nearest 100', () => {
  assert.equal(centsToRiel(100, 4100), 4100)
  assert.equal(centsToRiel(150, 4100), 6200) // 6150 -> 6200
  assert.equal(centsToRiel(50, 4100), 2100) // 2050 -> 2100
})
test('parseCents', () => {
  assert.equal(parseCents('1.5'), 150)
  assert.equal(parseCents('2'), 200)
  assert.equal(parseCents('0.05'), 5)
  assert.equal(parseCents('abc'), null)
  assert.equal(parseCents(''), null)
})
test('centsToInput', () => assert.equal(centsToInput(5), '0.05'))
