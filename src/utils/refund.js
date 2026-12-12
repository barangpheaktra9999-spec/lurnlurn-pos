// Partial returns. A sale keeps a list of refunds; money is integer cents.
const itemNet = (it) => it.priceCents * it.qty - (it.discountCents || 0)

// Total of already refunded cents.
export const refundedCents = (sale) => (sale.refunds || []).reduce((n, r) => n + r.cents, 0)

// Quantity of an item (by position in sale.items) already returned.
export const refundedQty = (sale, index) =>
  (sale.refunds || []).reduce((n, r) => n + (r.items.find((x) => x.index === index)?.qty || 0), 0)

// What the customer gets back for returning `qty` of item `index`: the item's net price (after its own
// discount) scaled so that all items together add up to the bill total (bill discount, points and VAT included).
export function refundValue(sale, index, qty) {
  const net = sale.items.reduce((n, it) => n + itemNet(it), 0)
  const it = sale.items[index]
  if (!it || net <= 0) return 0
  return Math.round(((itemNet(it) * qty) / it.qty) * (sale.totalCents / net))
}

// Checks and prices a refund request: picks = [{ index, qty }]. Returns { items, cents } or throws.
export function planRefund(sale, picks) {
  const items = picks.filter((p) => p.qty > 0)
  if (!items.length) throw new Error('nothing to refund')
  let cents = 0
  for (const p of items) {
    const it = sale.items[p.index]
    if (!it) throw new Error('bad item')
    if (p.qty + refundedQty(sale, p.index) > it.qty) throw new Error('too many')
    cents += refundValue(sale, p.index, p.qty)
  }
  cents = Math.min(cents, sale.totalCents - refundedCents(sale)) // never more than what is left
  return { items, cents }
}
