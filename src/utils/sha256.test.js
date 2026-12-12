import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { sha256Hex } from './sha256.js'

test('matches node crypto', () => {
  for (const s of ['', 'abc', '1234', 'salt:9876', 'x'.repeat(200)])
    assert.equal(sha256Hex(s), createHash('sha256').update(s).digest('hex'))
})
