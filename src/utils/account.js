// Service account (plan + service fee) and inbox messages that the company's backend will send to the app.
// The app only DISPLAYS these. Until the backend is connected, they come from the "sample data" button.
export const DAY = 24 * 60 * 60 * 1000

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const intOrNull = (v) => (Number.isInteger(v) && v >= 0 ? v : null)

// Only https links may be opened from a message or account (no javascript:, no http).
export function safeUrl(v) {
  try {
    const u = new URL(v)
    return u.protocol === 'https:' ? u.href : ''
  } catch {
    return ''
  }
}

// Phone / Telegram handle: digits, +, spaces, letters, underscore only.
const contact = (v) => str(v, 40).replace(/[^\w+@ ().-]/g, '')

// Checks and cleans an account object from the server. Throws on anything invalid.
export function validateAccount(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('bad account')
  const expiresAt = intOrNull(raw.expiresAt)
  if (expiresAt === null) throw new Error('bad expiresAt')
  const plan = raw.plan || {}
  const pay = raw.payment || {}
  const sup = raw.support || {}
  return {
    shopCode: str(raw.shopCode, 40),
    plan: { name: str(plan.name, 40) || 'Standard', priceCents: intOrNull(plan.priceCents) ?? 0, periodMonths: intOrNull(plan.periodMonths) || 1 },
    expiresAt,
    graceDays: intOrNull(raw.graceDays) ?? 7,
    payment: {
      bankName: str(pay.bankName, 60), accountName: str(pay.accountName, 80), accountNumber: str(pay.accountNumber, 40),
      khqr: str(pay.khqr, 600), reference: str(pay.reference, 60),
    },
    support: { phone: contact(sup.phone), telegram: contact(sup.telegram) },
    history: (Array.isArray(raw.history) ? raw.history : []).slice(0, 60).map((h) => ({
      id: str(String(h?.id ?? ''), 40), paidAt: intOrNull(h?.paidAt) ?? 0, amountCents: intOrNull(h?.amountCents) ?? 0, months: intOrNull(h?.months) ?? 1,
    })),
  }
}

// state: none | active | soon (7 days or less) | grace (expired, still inside the grace days) | overdue
export function accountStatus(account, now = Date.now()) {
  if (!account) return { state: 'none', days: 0 }
  const daysLeft = Math.ceil((account.expiresAt - now) / DAY)
  if (account.expiresAt >= now) return { state: daysLeft <= 7 ? 'soon' : 'active', days: daysLeft }
  const daysLate = Math.ceil((now - account.expiresAt) / DAY) // 1 = first day after expiry
  // the grace period lasts up to (and including) graceDays full days after expiry
  const inGrace = now <= account.expiresAt + account.graceDays * DAY
  return { state: inGrace ? 'grace' : 'overdue', days: daysLate }
}

const TYPES = ['announcement', 'update', 'billing', 'tip']

// One inbox message from the server. Needs a unique serverId so the same message is never stored twice.
export function validateMessage(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('bad message')
  const serverId = str(String(raw.serverId ?? ''), 60)
  if (!serverId) throw new Error('missing serverId')
  const text = (o) => ({ en: str(o?.en, 600), km: str(o?.km, 600) })
  const title = text(raw.title)
  if (!title.en && !title.km) throw new Error('missing title')
  return {
    serverId,
    type: TYPES.includes(raw.type) ? raw.type : 'announcement',
    title,
    body: text(raw.body),
    url: safeUrl(raw.url),
    createdAt: intOrNull(raw.createdAt) ?? Date.now(),
  }
}

// Sample data for demos (so the company can see the screens before the backend exists).
export function demoAccount(now = Date.now()) {
  return validateAccount({
    shopCode: 'LL-0001',
    plan: { name: 'Standard', priceCents: 500, periodMonths: 1 },
    expiresAt: now + 5 * DAY,
    graceDays: 7,
    payment: { bankName: 'ABA Bank', accountName: 'LurnLurn Co., Ltd', accountNumber: '000 123 456', reference: 'LL-0001' },
    support: { phone: '012 345 678', telegram: '@lurnlurn_support' },
    history: [
      { id: 'p3', paidAt: now - 25 * DAY, amountCents: 500, months: 1 },
      { id: 'p2', paidAt: now - 55 * DAY, amountCents: 500, months: 1 },
    ],
  })
}

export function demoMessages(now = Date.now()) {
  return [
    { serverId: 'demo-1', type: 'billing', title: { en: 'Service fee due soon', km: 'ថ្លៃសេវាជិតដល់ថ្ងៃកំណត់' }, body: { en: 'Your plan ends in 5 days. Open Account to pay.', km: 'គម្រោងរបស់អ្នកនឹងផុតកំណត់ក្នុង ៥ ថ្ងៃទៀត។ សូមចូល គណនី ដើម្បីបង់ប្រាក់។' }, createdAt: now - 2 * 3600e3 },
    { serverId: 'demo-2', type: 'update', title: { en: 'New version 2.2.0 is ready', km: 'កំណែថ្មី 2.2.0 រួចរាល់' }, body: { en: 'Faster scanning and a better invoice.', km: 'ស្កេនលឿនជាងមុន និងវិក្កយបត្រកាន់តែស្អាត។' }, createdAt: now - 26 * 3600e3 },
    { serverId: 'demo-3', type: 'announcement', title: { en: 'Pchum Ben holiday support hours', km: 'ម៉ោងគាំទ្រក្នុងឱកាសបុណ្យភ្ជុំបិណ្ឌ' }, body: { en: 'Support is open 8:00–12:00 during the holiday.', km: 'ផ្នែកគាំទ្របើកម៉ោង ៨:០០–១២:០០ ក្នុងអំឡុងពេលបុណ្យ។' }, createdAt: now - 3 * DAY },
    { serverId: 'demo-4', type: 'tip', title: { en: 'Tip: scan barcodes faster', km: 'គន្លឹះ៖ ស្កេនបាកូដឱ្យលឿន' }, body: { en: 'Turn on the flashlight in dim shops.', km: 'បើកភ្លើងពិល ពេលហាងងងឹត។' }, createdAt: now - 6 * DAY },
  ].map(validateMessage)
}
