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

// v3: inbox messages from the company (announcements, update notices, billing reminders).
// "serverId" is unique, so the same message can never be stored twice.
db.version(3).stores({
  products: '++id, name, createdAt, barcode',
  sales: '++id, createdAt, shiftId',
  settings: 'key',
  users: '++id, name',
  shifts: '++id, openedAt',
  messages: '++id, &serverId, createdAt',
})

// v4: customers (credit + loyalty points), their movements, expenses, restock log,
// held bills and an audit log (who did what). Old data is untouched.
db.version(4).stores({
  products: '++id, name, createdAt, barcode',
  sales: '++id, createdAt, shiftId',
  settings: 'key',
  users: '++id, name',
  shifts: '++id, openedAt',
  messages: '++id, &serverId, createdAt',
  customers: '++id, name, phone',
  customerTx: '++id, customerId, createdAt',
  expenses: '++id, createdAt',
  stockIns: '++id, productId, createdAt',
  holds: '++id, createdAt',
  audit: '++id, createdAt',
})
