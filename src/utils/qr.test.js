import test from 'node:test'
import assert from 'node:assert/strict'
import { makeQr } from './qr.js'

test('qr sizes grow with text', () => {
  assert.equal(makeQr('hello').size, 21) // version 1
  assert.ok(makeQr('x'.repeat(180)).size >= 49)
})
