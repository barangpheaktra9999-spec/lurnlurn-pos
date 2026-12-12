import { useState } from 'react'
import { priceCart } from '../utils/pricing'
import { applyChoices } from '../utils/options'
import { maxRedeem, pointsEarned } from '../utils/loyalty'

// The cart lives in memory (it is not saved until the sale is confirmed, unless it is put on hold).
// Each line keeps a COPY of name, price and cost, so later edits never change it.
// A line is identified by its "key": the product id, plus the chosen options (e.g. "5#Size=L").
// maxQty is a copy of the stock at the time of adding (null = not tracked); it is shared by all lines of a product.
let quickCounter = 0

export function useCart(settings, customers = []) {
  const [lines, setLines] = useState([]) // [{key, productId, name, priceCents, costCents, category, qty, maxQty, discount}]
  const [billDiscount, setBillDiscount] = useState(null)
  const [customerId, setCustomerId] = useState(null)
  const [useRedeem, setUseRedeem] = useState(false)

  const qtyOf = (productId) => lines.filter((l) => l.productId === productId).reduce((n, l) => n + l.qty, 0)

  // product + optional picked options ({ Size: 'L' }). Returns false when nothing was added (out of stock).
  function add(product, picked) {
    let suffix = '', extra = 0, optKey = ''
    if (product.options?.length) ({ suffix, extraCents: extra, key: optKey } = applyChoices(product.options, picked || {}))
    const key = product.id + (optKey ? '#' + optKey : '')
    const max = product.stock ?? null
    let added = true
    setLines((prev) => {
      const total = prev.filter((l) => l.productId === product.id).reduce((n, l) => n + l.qty, 0)
      if (max !== null && total >= max) { added = false; return prev }
      const found = prev.find((l) => l.key === key)
      if (found) return prev.map((l) => (l === found ? { ...l, qty: l.qty + 1 } : l))
      return [...prev, {
        key, productId: product.id, name: suffix ? `${product.name} (${suffix})` : product.name,
        priceCents: product.priceCents + extra, costCents: product.costCents, category: product.category, image: product.image,
        qty: 1, maxQty: max, discount: null,
      }]
    })
    return added
  }

  // An item typed in at the till (no product in the list).
  function addQuick({ name, priceCents }) {
    quickCounter += 1
    setLines((prev) => [...prev, { key: 'q' + quickCounter, productId: null, name: name || 'Item', priceCents, qty: 1, maxQty: null, discount: null }])
  }

  function change(key, delta) {
    setLines((prev) => {
      const target = prev.find((l) => l.key === key)
      if (!target) return prev
      const total = prev.filter((l) => l.productId === target.productId).reduce((n, l) => n + l.qty, 0)
      if (delta > 0 && target.maxQty !== null && total >= target.maxQty) return prev
      return prev.map((l) => (l.key === key ? { ...l, qty: l.qty + delta } : l)).filter((l) => l.qty > 0)
    })
  }

  const setDiscount = (key, discount) => setLines((prev) => prev.map((l) => (l.key === key ? { ...l, discount } : l)))

  const clear = () => {
    setLines([])
    setBillDiscount(null)
    setCustomerId(null)
    setUseRedeem(false)
  }

  // ----- price: VAT and loyalty points come from the settings and the chosen customer
  const customer = customers.find((c) => c.id === customerId) || null
  const vat = { vatMode: settings?.vatMode || 'off', vatPercent: settings?.vatPercent || 0 }
  const base = priceCart(lines, billDiscount, vat)
  const canRedeem = !!customer && settings?.loyaltyOn !== false
  const redeem = canRedeem && useRedeem
    ? maxRedeem(customer.points, settings.pointsValueCents, base.subtotalCents - base.billDiscountCents)
    : { points: 0, cents: 0 }
  const priced = redeem.cents ? priceCart(lines, billDiscount, { ...vat, redeemCents: redeem.cents }) : base
  const earned = customer && settings?.loyaltyOn !== false ? pointsEarned(priced.totalCents - (priced.vatMode === 'add' ? priced.vatCents : 0), settings.pointsPerDollar) : 0
  // how many points the customer could spend right now (for the "use points" switch)
  const spendable = canRedeem ? maxRedeem(customer.points, settings.pointsValueCents, base.subtotalCents - base.billDiscountCents) : { points: 0, cents: 0 }

  // a plain copy of the cart, for "hold bill"; load() puts it back
  const snapshot = () => ({ lines, billDiscount, customer: customerId })
  const load = (h) => {
    setLines(h.lines)
    setBillDiscount(h.billDiscount || null)
    setCustomerId(h.customer || null)
    setUseRedeem(false)
  }

  return {
    lines, priced, totalCents: priced.totalCents, billDiscount, setBillDiscount, setDiscount, add, addQuick, change, clear, qtyOf,
    customer, setCustomerId, useRedeem, setUseRedeem, redeem, spendable, earned, snapshot, load,
  }
}
