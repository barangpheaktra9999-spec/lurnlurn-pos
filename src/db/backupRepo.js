import { db } from './db'
import { validateBackup } from '../utils/backup'

// Replaces products, sales, shifts, settings, customers, expenses, restock log and audit log with the
// contents of a backup file. Users (and their PINs) are NOT touched, so you can never lock yourself out.
// The file is checked first; if anything is wrong nothing changes. Old backups (without customers etc.) still work.
export async function restoreAll(data) {
  const clean = validateBackup(data)
  const tables = [db.products, db.sales, db.shifts, db.settings, db.customers, db.customerTx, db.expenses, db.stockIns, db.audit]
  await db.transaction('rw', tables, async () => {
    await Promise.all(tables.map((t) => t.clear()))
    await db.products.bulkAdd(clean.products)
    await db.sales.bulkAdd(clean.sales)
    if (clean.shifts.length) await db.shifts.bulkAdd(clean.shifts)
    if (clean.settings.length) await db.settings.bulkAdd(clean.settings)
    if (clean.customers.length) await db.customers.bulkAdd(clean.customers)
    if (clean.customerTx.length) await db.customerTx.bulkAdd(clean.customerTx)
    if (clean.expenses.length) await db.expenses.bulkAdd(clean.expenses)
    if (clean.stockIns.length) await db.stockIns.bulkAdd(clean.stockIns)
    if (clean.audit.length) await db.audit.bulkAdd(clean.audit)
  })
  return { products: clean.products.length, sales: clean.sales.length, customers: clean.customers.length }
}
