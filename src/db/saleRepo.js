import { liveQuery } from 'dexie'
import { db } from './db'

// Watch sales created at or after "sinceMs" (newest first).
export function watchSalesSince(sinceMs, onChange) {
  const sub = liveQuery(() => db.sales.where('createdAt').aboveOrEqual(sinceMs).reverse().toArray()).subscribe({
    next: onChange,
    error: (e) => console.error(e),
  })
  return () => sub.unsubscribe()
}

// Save a sale AND reduce stock in one transaction.
// Resolves ONLY after the data is written, so the UI can safely say "Sale saved".
export async function saveSale(input) {
  const sale = { createdAt: Date.now(), ...input }
  sale.changeCents = sale.cashCents - sale.totalCents
  return db.transaction('rw', db.sales, db.products, async () => {
    sale.id = await db.sales.add(sale)
    for (const it of sale.items) {
      const p = await db.products.get(it.productId)
      if (p && p.stock != null) await db.products.update(p.id, { stock: Math.max(0, p.stock - it.qty) })
    }
    return sale
  })
}

// Everything in one object, for the JSON backup (PIN hashes are left out).
export async function exportAll() {
  const users = (await db.users.toArray()).map(({ id, name, role }) => ({ id, name, role }))
  return {
    exportedAt: new Date().toISOString(),
    products: await db.products.toArray(),
    sales: await db.sales.toArray(),
    shifts: await db.shifts.toArray(),
    settings: await db.settings.toArray(),
    users,
  }
}

// Cancel a sale: it stays in the history (marked void) but no longer counts in totals,
// and the stock of tracked products goes back up. All in one transaction.
export function voidSale(id, user) {
  return db.transaction('rw', db.sales, db.products, async () => {
    const sale = await db.sales.get(id)
    if (!sale || sale.voided) return sale
    for (const it of sale.items) {
      const p = await db.products.get(it.productId)
      if (p && p.stock != null) await db.products.update(p.id, { stock: p.stock + it.qty })
    }
    const patch = { voided: true, voidedAt: Date.now(), voidedBy: user?.name || '' }
    await db.sales.update(id, patch)
    return { ...sale, ...patch }
  })
}

export function allSales() {
  return db.sales.toArray()
}
