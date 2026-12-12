import { liveQuery } from 'dexie'
import { db } from './db'

// Defaults used until the user changes something
export const DEFAULT_SETTINGS = {
  rate: 4100, // KHR per 1 USD
  lang: 'km',
  bigText: false,
  theme: 'light',
  shopName: 'LurnLurn Shop',
  lowStockAt: 5,
  bakongId: '', // e.g. yourname@bank - needed for KHQR
  merchantName: '',
  merchantCity: 'Phnom Penh',
  shopAddress: '', // printed on receipts
  shopPhone: '',
  receiptFooter: '',
  // Where the app looks for new versions (a version.json you publish). Can be baked in at build time.
  vatMode: 'off', // 'off' | 'add' (VAT added on top) | 'included' (prices already include VAT)
  vatPercent: 10,
  vatNumber: '', // shown on the invoice
  loyaltyOn: true,
  pointsPerDollar: 1, // points earned per $1
  pointsValueCents: 100, // every 100 points is worth this many cents
  cashierMaxDiscount: 100, // highest % discount a cashier may give (100 = no limit)
  autoLockMin: 0, // lock the app after this many idle minutes (0 = never)
  khmerDigits: false, // show 123 as ១២៣
  onboardingDone: false,
  tourSeen: '', // version of the guide the user already saw
  account: null, // service plan from the company (see utils/account.js); null = not linked
  sound: true, // beep on scan, chime when a sale is paid
  printerAddress: '', // paired Bluetooth printer
  printerName: '',
  paperMm: 58, // 58 or 80
  autoPrint: false, // print right after each sale
  updateUrl: import.meta.env.VITE_UPDATE_URL || '',
  updateCheckedAt: 0,
  updateDismissed: '', // a version the user chose "Later" for
}

// Watch all settings; calls onChange({rate, lang, ...}) now and on every change.
export function watchSettings(onChange) {
  const sub = liveQuery(() => db.settings.toArray()).subscribe({
    next: (rows) => {
      const s = { ...DEFAULT_SETTINGS }
      rows.forEach((r) => (s[r.key] = r.value))
      onChange(s)
    },
    error: (e) => console.error(e),
  })
  return () => sub.unsubscribe()
}

export function saveSetting(key, value) {
  return db.settings.put({ key, value })
}
