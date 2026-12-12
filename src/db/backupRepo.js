import { db } from './db'
import { validateBackup } from '../utils/backup'

// Replaces products, sales, shifts and settings with the contents of a backup file.
// Users (and their PINs) are NOT touched, so you can never lock yourself out.
// The file is checked first; if anything is wrong nothing changes.
export async function restoreAll(data) {
  const clean = validateBackup(data)
  await db.transaction('rw', db.products, db.sales, db.shifts, db.settings, async () => {
    await Promise.all([db.products.clear(), db.sales.clear(), db.shifts.clear(), db.settings.clear()])
    await db.products.bulkAdd(clean.products)
    await db.sales.bulkAdd(clean.sales)
    if (clean.shifts.length) await db.shifts.bulkAdd(clean.shifts)
    if (clean.settings.length) await db.settings.bulkAdd(clean.settings)
  })
  return { products: clean.products.length, sales: clean.sales.length }
}
