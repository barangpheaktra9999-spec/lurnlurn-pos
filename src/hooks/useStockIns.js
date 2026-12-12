import { useEffect, useState } from 'react'
import { watchStockIns } from '../db/productRepo'

export function useStockIns() {
  const [rows, setRows] = useState([])
  useEffect(() => watchStockIns(setRows), [])
  return rows
}
