import { liveQuery } from 'dexie'
import { db } from './db'

// Held bills: a cart put aside (a customer is still choosing, or a table is still eating).
export function watchHolds(onChange) {
  const sub = liveQuery(() => db.holds.orderBy('createdAt').toArray()).subscribe({ next: onChange, error: (e) => console.error(e) })
  return () => sub.unsubscribe()
}

export const saveHold = ({ label, lines, billDiscount, customer }) =>
  db.holds.add({ label: String(label || '').trim().slice(0, 30), lines, billDiscount: billDiscount || null, customer: customer || null, createdAt: Date.now() })

export const removeHold = (id) => db.holds.delete(id)
