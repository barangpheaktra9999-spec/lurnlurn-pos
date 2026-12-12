import { liveQuery } from 'dexie'
import { db } from './db'
import { validateMessage } from '../utils/account'

// Watch the inbox (newest first). onChange gets an array of messages.
export function watchMessages(onChange) {
  const sub = liveQuery(() => db.messages.orderBy('createdAt').reverse().limit(100).toArray()).subscribe({
    next: onChange,
    error: (e) => console.error(e),
  })
  return () => sub.unsubscribe()
}

// Called by the sync / push code when the backend sends a message.
// Returns true if it was new, false if we already had it (same serverId) .
export async function receiveMessage(raw) {
  const msg = { ...validateMessage(raw), read: false }
  const exists = await db.messages.where('serverId').equals(msg.serverId).first()
  if (exists) return false
  await db.messages.add(msg)
  return true
}

export const markRead = (id) => db.messages.update(id, { read: true })
export const markAllRead = () => db.messages.toCollection().modify({ read: true })
export const clearMessages = () => db.messages.clear()
