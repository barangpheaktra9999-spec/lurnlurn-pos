import { liveQuery } from 'dexie'
import { db } from './db'
import { logAudit } from './auditRepo'
import { cleanOptions } from '../utils/options'

// stock: number or null (null = not tracked). Optional fields are left out when empty:
// barcode, image (small JPEG data URL), category, costCents (what the shop paid), expiresAt ("YYYY-MM-DD"),
// supplier, options (size / sugar / extras, see utils/options.js).
function clean({ name, priceCents, stock, barcode, image, category, costCents, expiresAt, supplier, options }) {
  const row = { name, priceCents, stock: stock ?? null }
  if (barcode) row.barcode = barcode
  if (image) row.image = image
  if (category) row.category = category
  if (Number.isInteger(costCents) && costCents >= 0) row.costCents = costCents
  if (/^\d{4}-\d{2}-\d{2}$/.test(expiresAt || '')) row.expiresAt = expiresAt
  if (supplier) row.supplier = String(supplier).trim().slice(0, 60)
  const opts = cleanOptions(options)
  if (opts.length) row.options = opts
  return row
}

export function watchProducts(onChange) {
  const sub = liveQuery(() => db.products.orderBy('createdAt').toArray()).subscribe({
    next: onChange,
    error: (e) => console.error(e),
  })
  return () => sub.unsubscribe()
}

export function addProduct(data) {
  return db.products.add({ ...clean(data), createdAt: Date.now() })
}

export async function updateProduct(id, data) {
  const old = await db.products.get(id)
  // rebuilt from the form, so a cleared field really disappears
  await db.products.put({ ...clean(data), id, createdAt: old.createdAt })
}

export function deleteProduct(id) {
  return db.products.delete(id)
}

// Stock came in (a delivery). Adds to the stock, remembers the cost and supplier, and writes the restock log.
export function restock({ productId, qty, costCents, supplier }, user) {
  return db.transaction('rw', db.products, db.stockIns, db.audit, async () => {
    const p = await db.products.get(productId)
    if (!p || !Number.isInteger(qty) || qty <= 0) throw new Error('bad restock')
    const patch = { stock: (p.stock ?? 0) + qty }
    if (Number.isInteger(costCents) && costCents >= 0) patch.costCents = costCents
    if (supplier) patch.supplier = String(supplier).trim().slice(0, 60)
    await db.products.update(productId, patch)
    await db.stockIns.add({ productId, name: p.name, qty, costCents: patch.costCents ?? p.costCents ?? null, supplier: patch.supplier || '', createdAt: Date.now(), by: user?.name || '' })
    await logAudit('stock.in', `${p.name} +${qty}`, user)
  })
}

export function watchStockIns(onChange) {
  const sub = liveQuery(() => db.stockIns.orderBy('createdAt').reverse().limit(100).toArray()).subscribe({ next: onChange, error: (e) => console.error(e) })
  return () => sub.unsubscribe()
}

// Adds many products at once (from a CSV file). The list must already be checked (see utils/importCsv.js).
export function importProducts(list, user) {
  return db.transaction('rw', db.products, db.audit, async () => {
    const now = Date.now()
    await db.products.bulkAdd(list.map((p, i) => ({ ...clean(p), createdAt: now + i })))
    await logAudit('products.import', `${list.length} products`, user)
    return list.length
  })
}
