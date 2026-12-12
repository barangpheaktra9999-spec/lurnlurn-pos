// Money helpers. Money is ALWAYS integer cents inside the app.
// Convert only when displaying or reading user input.

// Optional Khmer digits (១២៣) for everything this file formats. The App switches it from Settings.
let khmerDigits = false
export const setKhmerDigits = (on) => { khmerDigits = !!on }
const KH = '០១២៣៤៥៦៧៨៩'
export const digits = (text) => (khmerDigits ? String(text).replace(/\d/g, (d) => KH[d]) : String(text))

// 12345 -> "$123.45"
export function formatUsd(cents) {
  return digits('$' + (cents / 100).toFixed(2))
}

// USD cents -> Riel, rounded to the nearest 100 (rate = KHR per 1 USD)
export function centsToRiel(cents, rate) {
  return Math.round((cents * rate) / 10000) * 100
}

// 12345 -> "507,000 ៛" style string
export function formatRiel(cents, rate) {
  return digits(centsToRiel(cents, rate).toLocaleString('en-US')) + ' ៛'
}

// "1.5" -> 150. Returns null if the text is not a valid money amount.
export function parseCents(text) {
  const clean = String(text).trim().replace(',', '.')
  if (!/^\d+(\.\d{0,2})?$/.test(clean)) return null
  return Math.round(parseFloat(clean) * 100)
}

// 150 -> "1.50" (for filling an input box)
export function centsToInput(cents) {
  return (cents / 100).toFixed(2)
}
