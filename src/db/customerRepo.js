import { liveQuery } from 'dexie'
import { db } from './db'
import { logAudit } from './auditRepo'

// Customers: name, phone, balanceCents (money they owe us), points (loyalty).
export function watchCustomers(onChange) {
  const sub = liveQuery(() => db.customers.orderBy('name').toArray()).subscribe({ next: onChange, error: (e) => console.error(e) })
  return () => sub.unsubscribe()
}

export function watchCustomerTx(customerId, onChange) {
  const sub = liveQuery(() => db.customerTx.where('customerId').equals(customerId).reverse().sortBy('createdAt')).subscribe({ next: onChange, error: (e) => console.error(e) })
  return () => sub.unsubscribe()
}

const cleanCustomer = ({ name, phone, address, note }) => ({
  name: String(name || '').trim().slice(0, 60),
  phone: String(phone || '').replace(/[^\d+ ]/g, '').slice(0, 20),
  address: String(address || '').trim().slice(0, 120),
  note: String(note || '').trim().slice(0, 200),
})

export async function addCustomer(data) {
  const c = cleanCustomer(data)
  if (!c.name) throw new Error('name')
  return db.customers.add({ ...c, balanceCents: 0, points: 0, createdAt: Date.now() })
}

export const updateCustomer = (id, data) => db.customers.update(id, cleanCustomer(data))

// A customer who still owes money must not disappear by accident.
export async function removeCustomer(id, user) {
  const c = await db.customers.get(id)
  if (!c) return
  if (c.balanceCents > 0) throw new Error('owes')
  await db.transaction('rw', db.customers, db.customerTx, db.audit, async () => {
    await db.customers.delete(id)
    await db.customerTx.where('customerId').equals(id).delete()
    await logAudit('customer.remove', c.name, user)
  })
}

// The customer pays back some (or all) of what they owe. Returns the cents that were counted.
export function receivePayment(id, cents, user) {
  return db.transaction('rw', db.customers, db.customerTx, db.audit, async () => {
    const c = await db.customers.get(id)
    if (!c || !Number.isInteger(cents) || cents <= 0) throw new Error('bad payment')
    const paid = Math.min(cents, c.balanceCents)
    await db.customers.update(id, { balanceCents: c.balanceCents - paid })
    await db.customerTx.add({ customerId: id, createdAt: Date.now(), type: 'payment', cents: paid, by: user?.name || '' })
    await logAudit('customer.payment', `${c.name} $${(paid / 100).toFixed(2)}`, user)
    return paid
  })
}

export function adjustPoints(id, delta, user) {
  return db.transaction('rw', db.customers, db.customerTx, db.audit, async () => {
    const c = await db.customers.get(id)
    if (!c || !Number.isInteger(delta) || delta === 0) throw new Error('bad points')
    const points = Math.max(0, c.points + delta)
    await db.customers.update(id, { points })
    await db.customerTx.add({ customerId: id, createdAt: Date.now(), type: 'points', points: points - c.points, by: user?.name || '' })
    await logAudit('customer.points', `${c.name} ${delta > 0 ? '+' : ''}${delta}`, user)
  })
}
