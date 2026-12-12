import test from 'node:test'
import assert from 'node:assert/strict'
import { crc16, buildKhqr } from './khqr.js'

test('crc16 standard check value', () => assert.equal(crc16('123456789'), '29B1'))
test('payload ends with a valid checksum', () => {
  const p = buildKhqr({ bakongId: 'shop@abaa', merchantName: 'Shop', city: 'Phnom Penh', currency: 'USD', amount: '1.50', now: 1 })
  assert.equal(p.slice(-4), crc16(p.slice(0, -4)))
  assert.ok(p.includes('54041.50') || p.includes('54041.50'))
  assert.ok(p.startsWith('000201010212'))
})
