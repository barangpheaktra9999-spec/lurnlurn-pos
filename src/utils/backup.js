// Checks a backup file (made by "Export all data") before anything is restored.
// Returns the clean data, or throws an Error with a short reason.
const isInt = (n) => Number.isInteger(n) && n >= 0

export function validateBackup(data) {
  if (!data || typeof data !== 'object') throw new Error('not a backup file')
  const { products, sales, shifts = [], settings = [] } = data
  if (!Array.isArray(products) || !Array.isArray(sales)) throw new Error('missing products or sales')
  if (products.length > 20000 || sales.length > 200000) throw new Error('file too large')

  products.forEach((p) => {
    if (!p || typeof p.name !== 'string' || !isInt(p.priceCents)) throw new Error('bad product')
    if (p.image && !String(p.image).startsWith('data:image/')) throw new Error('bad product image')
  })
  sales.forEach((s) => {
    if (!s || !Array.isArray(s.items) || !isInt(s.totalCents) || !isInt(s.createdAt)) throw new Error('bad sale')
    s.items.forEach((i) => {
      if (typeof i.name !== 'string' || !isInt(i.priceCents) || !isInt(i.qty)) throw new Error('bad sale item')
    })
  })
  if (!Array.isArray(shifts) || !Array.isArray(settings)) throw new Error('bad shifts or settings')
  settings.forEach((r) => {
    if (!r || typeof r.key !== 'string') throw new Error('bad setting')
  })
  return { products, sales, shifts, settings }
}
