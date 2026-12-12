import { useEffect, useMemo, useState } from 'react'
import * as repo from '../db/saleRepo'
import * as backup from '../db/backupRepo'
import { startOfDay } from '../utils/stats'

// Sales of the last 30 days (voided ones included, marked), plus today's list and total.
export function useSales() {
  const [recent, setRecent] = useState([])
  useEffect(() => repo.watchSalesSince(startOfDay(29), setRecent), [])
  const sales = useMemo(() => recent.filter((s) => s.createdAt >= startOfDay(0)), [recent])
  const totalCents = sales.filter((s) => !s.voided).reduce((sum, s) => sum + (s.totalCents - (s.refunds || []).reduce((n, r) => n + r.cents, 0)), 0)
  return {
    sales, recent, totalCents,
    saveSale: repo.saveSale, voidSale: repo.voidSale, refundSale: repo.refundSale,
    exportAll: repo.exportAll, allSales: repo.allSales, restoreAll: backup.restoreAll,
  }
}
