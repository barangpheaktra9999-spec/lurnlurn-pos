import test from 'node:test'
import assert from 'node:assert/strict'
import { rasterToEscPos, toBase64 } from './escpos.js'

// 10x2 image: left pixel black on row 0, everything else white
function img(w, h, blackAt = []) {
  const data = new Uint8ClampedArray(w * h * 4).fill(255)
  blackAt.forEach(([x, y]) => { const i = (y * w + x) * 4; data[i] = data[i + 1] = data[i + 2] = 0 })
  return { width: w, height: h, data }
}

test('raster header and bit packing', () => {
  const b = rasterToEscPos(img(10, 2, [[0, 0], [9, 1]]), { feed: 3, cut: false })
  assert.deepEqual([...b.slice(0, 2)], [0x1b, 0x40]) // init
  assert.deepEqual([...b.slice(2, 10)], [0x1d, 0x76, 0x30, 0, 2, 0, 2, 0]) // 2 bytes/row, 2 rows
  assert.deepEqual([...b.slice(10, 14)], [0x80, 0x00, 0x00, 0x40]) // row0: x=0 ; row1: x=9 -> 2nd byte bit 6
  assert.deepEqual([...b.slice(14)], [0x1b, 0x64, 3]) // feed
})
test('tall images are split into bands and cut is appended', () => {
  const b = rasterToEscPos(img(8, 200))
  const headers = []
  for (let i = 0; i < b.length - 3; i++) if (b[i] === 0x1d && b[i + 1] === 0x76 && b[i + 2] === 0x30) headers.push(i)
  assert.equal(headers.length, 3) // 96 + 96 + 8 rows
  assert.deepEqual([...b.slice(-4)], [0x1d, 0x56, 0x42, 0])
})
test('transparent counts as white; base64 works', () => {
  const d = { width: 8, height: 1, data: new Uint8ClampedArray(8 * 4) } // all zero = transparent
  assert.equal(rasterToEscPos(d, { cut: false, feed: 0 })[10], 0)
  assert.equal(toBase64(Uint8Array.from([104, 105])), 'aGk=')
})
