// Pure logic for the on-screen number pad (so it is easy to test).
// key: '0'-'9', '.', or 'back'. Returns the new text.
export function applyKey(value, key, { decimal = false, maxLen = 7 } = {}) {
  if (key === 'back') return value.slice(0, -1)
  if (key === '.') {
    if (!decimal || value.includes('.')) return value
    return (value || '0') + '.'
  }
  if (!/^\d$/.test(key)) return value
  if (value.length >= maxLen) return value
  if (value.includes('.') && value.split('.')[1].length >= 2) return value // max 2 decimals
  if (decimal && value === '0') return key // money: no leading zero (PINs may start with 0)
  return value + key
}

// Handy cash buttons: the exact total, then the next "round" bills above it.
export function cashSuggestions(totalCents) {
  const out = new Set()
  for (const step of [100, 500, 1000, 2000, 5000, 10000]) {
    const v = Math.ceil(totalCents / step) * step
    if (v > totalCents) out.add(v)
    if (out.size >= 3) break
  }
  return [...out]
}
