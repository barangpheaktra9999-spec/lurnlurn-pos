// Expiry dates (food). Stored as a "YYYY-MM-DD" text, shown as: expired / soon / ok.
export const DAY = 24 * 60 * 60 * 1000

export function expiryState(dateText, now = Date.now(), soonDays = 14) {
  if (!dateText || !/^\d{4}-\d{2}-\d{2}$/.test(dateText)) return { state: 'none', days: 0 }
  const [y, m, d] = dateText.split('-').map(Number)
  const end = new Date(y, m - 1, d, 23, 59, 59).getTime()
  const days = Math.ceil((end - now) / DAY)
  if (end < now) return { state: 'expired', days: Math.abs(Math.floor((now - end) / DAY)) }
  return { state: days <= soonDays ? 'soon' : 'ok', days }
}
