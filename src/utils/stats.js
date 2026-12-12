import { refundedCents, refundedQty } from './refund.js'

// What a sale is really worth after returns (a voided sale is worth 0).
export const netCents = (s) => (s.voided ? 0 : s.totalCents - refundedCents(s))

// Splits a sale into how it was paid: { cash, khqr, credit } in cents (before returns).
export function paidBy(s) {
  if (s.payments?.length) {
    const out = { cash: 0, khqr: 0, credit: 0 }
    s.payments.forEach((p) => { out[p.method] = (out[p.method] || 0) + p.cents })
    return out
  }
  if (s.method === 'khqr') return { cash: 0, khqr: s.totalCents, credit: 0 }
  if (s.method === 'credit') return { cash: s.cashCents || 0, khqr: 0, credit: s.creditCents ?? s.totalCents - (s.cashCents || 0) }
  return { cash: s.totalCents, khqr: 0, credit: 0 }
}

// Totals per day for the last N days (oldest first). Used by the sales chart.
export function dailyTotals(sales, days = 7, now = new Date()) {
  const out = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now)
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() - i)
    out.push({ start: d.getTime(), date: d, cents: 0 })
  }
  sales.forEach((s) => {
    if (s.voided) return
    for (let i = out.length - 1; i >= 0; i--) {
      if (s.createdAt >= out[i].start) { out[i].cents += netCents(s); break }
    }
  })
  return out
}

// Line total of one sale item (price x qty minus its discount).
const itemCents = (it) => it.priceCents * it.qty - (it.discountCents || 0)
const live = (arr) => arr.filter((s) => !s.voided)

// Best sellers by quantity.
export function topProducts(sales, n = 5) {
  const map = new Map()
  sales.filter((s) => !s.voided).forEach((s) =>
    s.items.forEach((it, idx) => {
      const back = refundedQty(s, idx)
      const row = map.get(it.name) || { name: it.name, qty: 0, cents: 0 }
      row.qty += it.qty - back
      row.cents += Math.round(itemCents(it) * ((it.qty - back) / it.qty))
      map.set(it.name, row)
    }),
  )
  return [...map.values()].sort((a, b) => b.qty - a.qty || b.cents - a.cents).slice(0, n)
}

// Numbers for the dashboard cards.
export function summarize(allSales) {
  const sales = live(allSales)
  const bills = sales.length
  const totalCents = sales.reduce((n, s) => n + netCents(s), 0)
  const items = sales.reduce((n, s) => n + s.items.reduce((m, it, i) => m + it.qty - refundedQty(s, i), 0), 0)
  let cashCents = 0, khqrCents = 0, creditCents = 0
  sales.forEach((s) => {
    const p = paidBy(s)
    const keep = s.totalCents ? netCents(s) / s.totalCents : 0 // returns shrink every part of the payment equally
    cashCents += Math.round(p.cash * keep)
    khqrCents += Math.round(p.khqr * keep)
    creditCents += Math.round(p.credit * keep)
  })
  return { bills, items, totalCents, khqrCents, cashCents, creditCents, avgCents: bills ? Math.round(totalCents / bills) : 0 }
}

// Today vs yesterday. pct is null when yesterday had no sales.
export function vsYesterday(weekSales, now = new Date()) {
  const [y, t] = dailyTotals(weekSales, 2, now)
  return { todayCents: t.cents, yesterdayCents: y.cents, pct: y.cents ? Math.round(((t.cents - y.cents) / y.cents) * 100) : null }
}

// Midnight (start of the day) N days ago, in milliseconds.
export function startOfDay(daysAgo = 0) {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - daysAgo)
  return d.getTime()
}

// ---------- profit, expenses and breakdowns ----------

// Cost of the goods sold (items without a known cost count as 0, and are reported in unknownCost).
export function cogs(allSales) {
  let cents = 0, unknown = 0
  live(allSales).forEach((s) =>
    s.items.forEach((it, i) => {
      const qty = it.qty - refundedQty(s, i)
      if (it.costCents == null) unknown += qty
      else cents += it.costCents * qty
    }),
  )
  return { cents, unknown }
}

// Profit = sales without VAT - cost of goods - expenses.
export function profit(allSales, expenses = []) {
  const sales = live(allSales)
  // sales without VAT (VAT belongs to the tax office, not to the shop)
  const revenue = sales.reduce((n, s) => {
    const keep = s.totalCents ? netCents(s) / s.totalCents : 0
    return n + netCents(s) - Math.round((s.vatCents || 0) * keep)
  }, 0)
  const cost = cogs(sales)
  const expenseCents = expenses.reduce((n, e) => n + e.cents, 0)
  return { revenueCents: revenue, costCents: cost.cents, unknownCost: cost.unknown, expenseCents, profitCents: revenue - cost.cents - expenseCents }
}

// Sales per hour of the day (0-23): [{ hour, cents, bills }]
export function byHour(allSales) {
  const out = Array.from({ length: 24 }, (_, hour) => ({ hour, cents: 0, bills: 0 }))
  live(allSales).forEach((s) => {
    const h = new Date(s.createdAt).getHours()
    out[h].cents += netCents(s)
    out[h].bills++
  })
  return out
}

function groupBy(allSales, keyOf, label) {
  const map = new Map()
  live(allSales).forEach((s) => {
    const k = keyOf(s) || label
    const row = map.get(k) || { name: k, cents: 0, bills: 0 }
    row.cents += netCents(s)
    row.bills++
    map.set(k, row)
  })
  return [...map.values()].sort((a, b) => b.cents - a.cents)
}
export const byCashier = (sales) => groupBy(sales, (s) => s.cashierName, '-')

// Revenue per product category (uses the category copied onto each sale item).
export function byCategory(allSales, noCategory = '-') {
  const map = new Map()
  live(allSales).forEach((s) =>
    s.items.forEach((it, i) => {
      const k = it.category || noCategory
      const qty = it.qty - refundedQty(s, i)
      const row = map.get(k) || { name: k, cents: 0, qty: 0 }
      row.cents += Math.round(itemCents(it) * (qty / it.qty))
      row.qty += qty
      map.set(k, row)
    }),
  )
  return [...map.values()].sort((a, b) => b.cents - a.cents)
}

// End-of-day report (Z-report) numbers.
export function zReport(allSales, expenses = []) {
  const sum = summarize(allSales)
  const live1 = live(allSales)
  return {
    ...sum,
    voidedCount: allSales.filter((s) => s.voided).length,
    refundCents: live1.reduce((n, s) => n + refundedCents(s), 0),
    discountCents: live1.reduce((n, s) => n + (s.discountCents || 0), 0),
    vatCents: live1.reduce((n, s) => n + (s.vatCents || 0), 0),
    expenseCents: expenses.reduce((n, e) => n + e.cents, 0),
    top: topProducts(allSales, 5),
  }
}
