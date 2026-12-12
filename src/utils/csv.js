// CSV export of sales (opens in Excel / Google Sheets).

// A cell starting with = + - @ can run as a formula in Excel, so we put a ' in front (CSV injection guard).
function cell(v) {
  let s = v == null ? '' : String(v)
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}

const usd = (c) => (c / 100).toFixed(2)
const pad = (n) => String(n).padStart(2, '0')

export function salesToCsv(sales) {
  const head = ['id', 'date', 'time', 'cashier', 'method', 'status', 'items', 'gross_usd', 'discount_usd', 'total_usd', 'cash_usd', 'change_usd']
  const rows = [...sales].sort((a, b) => a.createdAt - b.createdAt).map((s) => {
    const d = new Date(s.createdAt)
    return [
      s.id,
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      `${pad(d.getHours())}:${pad(d.getMinutes())}`,
      s.cashierName || '',
      s.method || 'cash',
      s.voided ? 'void' : 'ok',
      s.items.map((i) => `${i.name} x${i.qty}`).join('; '),
      usd(s.grossCents ?? s.totalCents),
      usd(s.discountCents ?? 0),
      usd(s.totalCents),
      usd(s.cashCents ?? s.totalCents),
      usd(s.changeCents ?? 0),
    ]
  })
  // BOM so Excel reads Khmer text correctly
  return '﻿' + [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n'
}
