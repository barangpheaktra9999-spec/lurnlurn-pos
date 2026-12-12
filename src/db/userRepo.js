import { liveQuery } from 'dexie'
import { db } from './db'
import { sha256Hex } from '../utils/sha256'

export function watchUsers(onChange) {
  const sub = liveQuery(() => db.users.toArray()).subscribe({ next: onChange, error: (e) => console.error(e) })
  return () => sub.unsubscribe()
}

function randomSalt() {
  const a = new Uint8Array(8)
  crypto.getRandomValues(a)
  return [...a].map((b) => b.toString(16).padStart(2, '0')).join('')
}

// PINs are stored as a salted hash, never as plain text.
export function addUser({ name, role, pin }) {
  const salt = randomSalt()
  return db.users.add({ name, role, salt, pinHash: sha256Hex(salt + pin), createdAt: Date.now() })
}

export function removeUser(id) {
  return db.users.delete(id)
}

export function pinMatches(user, pin) {
  return sha256Hex(user.salt + pin) === user.pinHash
}
