import { useEffect, useState } from 'react'
import { watchAudit } from '../db/auditRepo'

export function useAudit() {
  const [rows, setRows] = useState([])
  useEffect(() => watchAudit(setRows), [])
  return rows
}
