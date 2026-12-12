import { liveQuery } from 'dexie'
import { db } from './db'

// Writes one line to the audit log. Safe to call inside another transaction (the table must be listed there).
export const logAudit = (action, detail, user) =>
  db.audit.add({ createdAt: Date.now(), action, detail: String(detail || '').slice(0, 200), by: user?.name || '' })

export function watchAudit(onChange) {
  const sub = liveQuery(() => db.audit.orderBy('createdAt').reverse().limit(200).toArray()).subscribe({ next: onChange, error: (e) => console.error(e) })
  return () => sub.unsubscribe()
}
