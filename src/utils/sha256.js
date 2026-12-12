// Small pure-JS SHA-256 (works on http:// too, where crypto.subtle is missing).
// Used only to hash cashier PINs.
const rotr = (x, n) => (x >>> n) | (x << (32 - n))

export function sha256Hex(text) {
  const bytes = [...new TextEncoder().encode(text)]
  const primes = []
  for (let n = 2; primes.length < 64; n++) if (primes.every((p) => n % p)) primes.push(n)
  const frac = (x) => Math.floor((x - Math.floor(x)) * 2 ** 32)
  const K = primes.map((p) => frac(Math.cbrt(p)))
  let H = primes.slice(0, 8).map((p) => frac(Math.sqrt(p)))

  const bitLen = bytes.length * 8
  bytes.push(0x80)
  while (bytes.length % 64 !== 56) bytes.push(0)
  for (const v of [Math.floor(bitLen / 2 ** 32), bitLen >>> 0])
    for (let s = 24; s >= 0; s -= 8) bytes.push((v >>> s) & 255)

  for (let o = 0; o < bytes.length; o += 64) {
    const w = new Array(64)
    for (let i = 0; i < 16; i++)
      w[i] = ((bytes[o + 4 * i] << 24) | (bytes[o + 4 * i + 1] << 16) | (bytes[o + 4 * i + 2] << 8) | bytes[o + 4 * i + 3]) >>> 0
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0
    }
    let [a, b, c, d, e, f, g, h] = H
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
      const ch = (e & f) ^ (~e & g)
      const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const t2 = (S0 + maj) >>> 0
      h = g; g = f; f = e; e = (d + t1) >>> 0
      d = c; c = b; b = a; a = (t1 + t2) >>> 0
    }
    H = H.map((v, i) => (v + [a, b, c, d, e, f, g, h][i]) >>> 0)
  }
  return H.map((v) => v.toString(16).padStart(8, '0')).join('')
}
