import test from 'node:test'
import assert from 'node:assert/strict'
import { applyKey, cashSuggestions } from './keypad.js'

test('typing digits and decimals', () => {
  let v = ''
  for (const k of ['1', '2', '.', '5', '0', '9']) v = applyKey(v, k, { decimal: true })
  assert.equal(v, '12.50') // third decimal ignored
  assert.equal(applyKey('12.50', 'back'), '12.5')
  assert.equal(applyKey('', '.', { decimal: true }), '0.')
  assert.equal(applyKey('', '.', { decimal: false }), '')
  assert.equal(applyKey('0', '5', { decimal: true }), '5')
  assert.equal(applyKey('0', '0'), '00') // PIN digits are kept
})
test('pin max length', () => assert.equal(applyKey('123456', '7', { maxLen: 6 }), '123456'))
test('cash suggestions are above the total', () => {
  assert.deepEqual(cashSuggestions(450), [500, 1000, 2000])
  assert.deepEqual(cashSuggestions(300), [500, 1000, 2000])
  assert.ok(cashSuggestions(1).every((v) => v > 1))
})
