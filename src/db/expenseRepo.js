import { liveQuery } from 'dexie'
import { db } from './db'
import { logAudit } from './auditRepo'

export function watchExpensesSince(sinceMs, onChange) {
  const sub = liveQuery(() => db.expenses.where('createdAt').aboveOrEqual(sinceMs).reverse().toArray()).subscribe({ next: onChange, error: (e) => console.error(e) })
  return () => sub.unsubscribe()
}

export async function addExpense({ name, cents, note }, user) {
  if (!Number.isInteger(cents) || cents <= 0) throw new Error('bad amount')
  const row = { name: String(name || '').trim().slice(0, 60) || '-', cents, note: String(note || '').trim().slice(0, 200), createdAt: Date.now(), by: user?.name || '' }
  await db.transaction('rw', db.expenses, db.audit, async () => {
    await db.expenses.add(row)
    await logAudit('expense.add', `${row.name} $${(cents / 100).toFixed(2)}`, user)
  })
}

export const removeExpense = (id, user) =>
  db.transaction('rw', db.expenses, db.audit, async () => {
    const e = await db.expenses.get(id)
    await db.expenses.delete(id)
    if (e) await logAudit('expense.remove', `${e.name} $${(e.cents / 100).toFixed(2)}`, user)
  })
