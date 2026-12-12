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
