// Discount + total math. All values are integer cents.
// A discount looks like { type: 'percent', value: 10 } or { type: 'amount', value: 50 } (cents).

// How many cents a discount takes off a base price (never more than the base).
export function discountCents(baseCents, d) {
  if (!d || !(d.value > 0)) return 0
  const raw = d.type === 'percent' ? Math.round((baseCents * d.value) / 100) : d.value
  return Math.min(Math.max(raw, 0), baseCents)
}

// Prices a whole cart: per-item discounts first, then the whole-bill discount, then loyalty points,
// then VAT. opts: { redeemCents, vatMode: 'off' | 'add' | 'included', vatPercent }
//  - 'add'      VAT is added on top of the prices
//  - 'included' prices already contain VAT; we only show how much of the total is VAT
export function priceCart(lines, billDiscount, opts = {}) {
  const { redeemCents = 0, vatMode = 'off', vatPercent = 0 } = opts
  let gross = 0
  let lineDisc = 0
  const priced = lines.map((l) => {
    const base = l.priceCents * l.qty
    const disc = discountCents(base, l.discount)
    gross += base
    lineDisc += disc
    return { ...l, baseCents: base, discountCents: disc, totalCents: base - disc }
  })
  const subtotal = gross - lineDisc
  const billDisc = discountCents(subtotal, billDiscount)
  const redeem = Math.min(Math.max(redeemCents, 0), subtotal - billDisc)
  const after = subtotal - billDisc - redeem
  let vat = 0
  if (vatMode === 'add') vat = Math.round((after * vatPercent) / 100)
  else if (vatMode === 'included') vat = Math.round((after * vatPercent) / (100 + vatPercent))
  return {
    lines: priced,
    grossCents: gross,
    lineDiscountCents: lineDisc,
    subtotalCents: subtotal,
    billDiscountCents: billDisc,
    redeemCents: redeem,
    discountCents: lineDisc + billDisc,
    vatCents: vat,
    vatMode,
    totalCents: vatMode === 'add' ? after + vat : after,
  }
}
