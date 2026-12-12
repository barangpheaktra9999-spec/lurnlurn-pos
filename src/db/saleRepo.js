import { liveQuery } from 'dexie'
import { db } from './db'
import { logAudit } from './auditRepo'
import { planRefund } from '../utils/refund'

// Watch sales created at or after "sinceMs" (newest first).
export function watchSalesSince(sinceMs, onChange) {
  const sub = liveQuery(() => db.sales.where('createdAt').aboveOrEqual(sinceMs).reverse().toArray()).subscribe({
    next: onChange,
    error: (e) => console.error(e),
  })
  return () => sub.unsubscribe()
}

// Save a sale AND update stock, the customer's debt and points in ONE transaction.
// Resolves ONLY after the data is written, so the UI can safely say "Sale saved".
// Optional input: customerId, creditCents (unpaid part), pointsEarned, pointsRedeemed, payments, vatCents...
export async function saveSale(input) {
  const sale = { createdAt: Date.now(), ...input }
  if (sale.changeCents == null) sale.changeCents = sale.cashCents - sale.totalCents
  return db.transaction('rw', db.sales, db.products, db.customers, db.customerTx, async () => {
    sale.id = await db.sales.add(sale)
    for (const it of sale.items) {
      if (it.productId == null) continue // a quick-sell item has no product
      const p = await db.products.get(it.productId)
      if (p && p.stock != null) await db.products.update(p.id, { stock: Math.max(0, p.stock - it.qty) })
    }
    const c = sale.customerId ? await db.customers.get(sale.customerId) : null
    if (c) {
      const credit = sale.creditCents || 0
      const earned = sale.pointsEarned || 0
      const spent = sale.pointsRedeemed || 0
      await db.customers.update(c.id, { balanceCents: c.balanceCents + credit, points: Math.max(0, c.points + earned - spent) })
      const base = { customerId: c.id, createdAt: sale.createdAt, saleId: sale.id }
      if (credit) await db.customerTx.add({ ...base, type: 'credit', cents: credit })
      if (earned) await db.customerTx.add({ ...base, type: 'earn', points: earned })
      if (spent) await db.customerTx.add({ ...base, type: 'redeem', points: -spent })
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
    customers: await db.customers.toArray(),
    customerTx: await db.customerTx.toArray(),
    expenses: await db.expenses.toArray(),
    stockIns: await db.stockIns.toArray(),
    audit: await db.audit.toArray(),
    users,
  }
}

const money = (c) => '$' + (c / 100).toFixed(2)

// Cancel a sale: it stays in the history (marked void) but no longer counts in totals,
// the stock goes back up and the customer's debt and points are put back. All in one transaction.
export function voidSale(id, user) {
  return db.transaction('rw', db.sales, db.products, db.customers, db.customerTx, db.audit, async () => {
    const sale = await db.sales.get(id)
    if (!sale || sale.voided) return sale
    const returned = {} // item index -> qty already returned (those were restocked by the refund)
    ;(sale.refunds || []).forEach((r) => r.items.forEach((x) => { returned[x.index] = (returned[x.index] || 0) + x.qty }))
    for (const [i, it] of sale.items.entries()) {
      if (it.productId == null) continue
      const p = await db.products.get(it.productId)
      const qty = it.qty - (returned[i] || 0)
      if (p && p.stock != null && qty > 0) await db.products.update(p.id, { stock: p.stock + qty })
    }
    await undoCustomer(sale, (sale.creditCents || 0) - (sale.creditRefunded || 0)) // debt left after any refunds
    const patch = { voided: true, voidedAt: Date.now(), voidedBy: user?.name || '' }
    await db.sales.update(id, patch)
    await logAudit('sale.void', `#${id} ${money(sale.totalCents)}`, user)
    return { ...sale, ...patch }
  })
}

// Puts a customer's debt and points back after a void (creditBack = how much debt to remove).
async function undoCustomer(sale, creditBack) {
  const c = sale.customerId ? await db.customers.get(sale.customerId) : null
  if (!c) return
  await db.customers.update(c.id, {
    balanceCents: Math.max(0, c.balanceCents - creditBack),
    points: Math.max(0, c.points - (sale.pointsEarned || 0) + (sale.pointsRedeemed || 0)),
  })
  await db.customerTx.add({ customerId: c.id, createdAt: Date.now(), type: 'void', saleId: sale.id, cents: -creditBack })
}

// Partial return: picks = [{ index, qty }]. Items go back into stock, the refund is added to the sale.
// If the sale was (partly) on credit, the customer's debt is reduced first.
export function refundSale(id, picks, user) {
  return db.transaction('rw', db.sales, db.products, db.customers, db.customerTx, db.audit, async () => {
    const sale = await db.sales.get(id)
    if (!sale || sale.voided) throw new Error('cannot refund')
    const plan = planRefund(sale, picks)
    for (const p of plan.items) {
      const it = sale.items[p.index]
      if (it.productId == null) continue
      const prod = await db.products.get(it.productId)
      if (prod && prod.stock != null) await db.products.update(prod.id, { stock: prod.stock + p.qty })
    }
    const refund = { at: Date.now(), by: user?.name || '', items: plan.items, cents: plan.cents }
    const owedBefore = sale.creditCents || 0
    const fromDebt = Math.min(plan.cents, Math.max(0, owedBefore - (sale.creditRefunded || 0)))
    const patch = { refunds: [...(sale.refunds || []), refund], creditRefunded: (sale.creditRefunded || 0) + fromDebt }
    await db.sales.update(id, patch)
    if (fromDebt > 0 && sale.customerId) {
      const c = await db.customers.get(sale.customerId)
      if (c) {
        await db.customers.update(c.id, { balanceCents: Math.max(0, c.balanceCents - fromDebt) })
        await db.customerTx.add({ customerId: c.id, createdAt: Date.now(), type: 'refund', saleId: id, cents: -fromDebt })
      }
    }
    await logAudit('sale.refund', `#${id} ${money(plan.cents)}`, user)
    return { ...sale, ...patch }
  })
}

export function allSales() {
  return db.sales.toArray()
}
