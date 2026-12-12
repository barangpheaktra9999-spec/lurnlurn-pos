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
      if (s.createdAt >= out[i].start) { out[i].cents += s.totalCents; break }
    }
  })
  return out
}

// Line total of one sale item (price x qty minus its discount).
const itemCents = (it) => it.priceCents * it.qty - (it.discountCents || 0)

// Best sellers by quantity.
export function topProducts(sales, n = 5) {
  const map = new Map()
  sales.filter((s) => !s.voided).forEach((s) =>
    s.items.forEach((it) => {
      const row = map.get(it.name) || { name: it.name, qty: 0, cents: 0 }
      row.qty += it.qty
      row.cents += itemCents(it)
      map.set(it.name, row)
    }),
  )
  return [...map.values()].sort((a, b) => b.qty - a.qty || b.cents - a.cents).slice(0, n)
}

// Numbers for the dashboard cards.
export function summarize(allSales) {
  const sales = allSales.filter((s) => !s.voided)
  const bills = sales.length
  const totalCents = sales.reduce((n, s) => n + s.totalCents, 0)
  const items = sales.reduce((n, s) => n + s.items.reduce((m, it) => m + it.qty, 0), 0)
  const khqrCents = sales.filter((s) => s.method === 'khqr').reduce((n, s) => n + s.totalCents, 0)
  return {
    bills, items, totalCents, khqrCents,
    cashCents: totalCents - khqrCents,
    avgCents: bills ? Math.round(totalCents / bills) : 0,
  }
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
