// The ONLY file that creates the Dexie database.
// Components must never import this directly - use the repositories.
import Dexie from 'dexie'

export const db = new Dexie('phone-pos')

// v1: products, sales, settings
db.version(1).stores({
  products: '++id, name, createdAt',
  sales: '++id, createdAt',
  settings: 'key',
})

// v2: barcode index on products, shift index on sales, users and shifts tables.
// Old rows keep working: a missing "stock" means "not tracked".
db.version(2).stores({
  products: '++id, name, createdAt, barcode',
  sales: '++id, createdAt, shiftId',
  settings: 'key',
  users: '++id, name',
  shifts: '++id, openedAt',
})
