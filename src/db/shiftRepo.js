import { liveQuery } from 'dexie'
import { db } from './db'

// Calls onChange(shift) with the open shift, or null if none is open.
export function watchOpenShift(onChange) {
  const sub = liveQuery(() => db.shifts.filter((s) => !s.closedAt).first()).subscribe({
    next: (s) => onChange(s ?? null),
    error: (e) => console.error(e),
  })
  return () => sub.unsubscribe()
}

export function openShift({ openingCents, user }) {
  return db.shifts.add({ openedAt: Date.now(), openingCents, userId: user.id, userName: user.name })
}

// Closes the shift and returns a summary the cashier can read.
export async function closeShift(id, countedCents) {
  return db.transaction('rw', db.shifts, db.sales, async () => {
    const shift = await db.shifts.get(id)
    const sales = (await db.sales.where('shiftId').equals(id).toArray()).filter((s) => !s.voided)
    const cashSalesCents = sales.filter((s) => s.method !== 'khqr').reduce((n, s) => n + s.totalCents, 0)
    const khqrSalesCents = sales.filter((s) => s.method === 'khqr').reduce((n, s) => n + s.totalCents, 0)
    const expectedCents = shift.openingCents + cashSalesCents
    const summary = {
      closedAt: Date.now(), countedCents, expectedCents, cashSalesCents, khqrSalesCents,
      differenceCents: countedCents - expectedCents, salesCount: sales.length,
    }
    await db.shifts.update(id, summary)
    return { ...shift, ...summary }
  })
}
