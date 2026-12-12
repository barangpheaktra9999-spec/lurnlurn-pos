import test from 'node:test'
import assert from 'node:assert/strict'
import { DAY, validateAccount, accountStatus, validateMessage, safeUrl, demoAccount, demoMessages } from './account.js'

const NOW = new Date(2026, 11, 12, 12).getTime()
const acc = (offsetDays, grace = 7) => validateAccount({ expiresAt: NOW + offsetDays * DAY, graceDays: grace })

test('status: active / soon / grace / overdue', () => {
  assert.equal(accountStatus(null, NOW).state, 'none')
  assert.equal(accountStatus(acc(30), NOW).state, 'active')
  assert.equal(accountStatus(acc(7), NOW).state, 'soon')
  assert.equal(accountStatus(acc(1), NOW).state, 'soon')
  assert.equal(accountStatus(acc(-1), NOW).state, 'grace')
  assert.equal(accountStatus(acc(-7), NOW).state, 'grace')
  assert.equal(accountStatus(acc(-9), NOW).state, 'overdue')
  assert.equal(accountStatus(acc(-3, 0), NOW).state, 'overdue')
})
test('account validation cleans input', () => {
  const a = validateAccount({ expiresAt: 1, plan: { name: 'X'.repeat(99), priceCents: -5 }, support: { phone: '012<script>', telegram: '@abc' } })
  assert.equal(a.plan.name.length, 40)
  assert.equal(a.plan.priceCents, 0)
  assert.ok(!a.support.phone.includes('<'))
  assert.throws(() => validateAccount({}))
  assert.throws(() => validateAccount({ expiresAt: 'tomorrow' }))
})
test('message validation', () => {
  assert.throws(() => validateMessage({ title: { en: 'x' } })) // no id
  assert.throws(() => validateMessage({ serverId: '1' })) // no title
  const m = validateMessage({ serverId: 7, type: 'weird', title: { km: 'សួស្តី' }, url: 'javascript:alert(1)' })
  assert.equal(m.type, 'announcement')
  assert.equal(m.url, '')
  assert.equal(safeUrl('https://a.com/x'), 'https://a.com/x')
  assert.equal(safeUrl('http://a.com'), '')
})
test('demo data is valid', () => {
  assert.equal(accountStatus(demoAccount(NOW), NOW).state, 'soon')
  assert.equal(demoMessages(NOW).length, 4)
})
