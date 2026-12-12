import { useEffect, useState } from 'react'
import * as repo from '../db/expenseRepo'

// Expenses since a date (ms). Newest first.
export function useExpenses(sinceMs) {
  const [expenses, setExpenses] = useState([])
  useEffect(() => repo.watchExpensesSince(sinceMs, setExpenses), [sinceMs])
  return { expenses, addExpense: repo.addExpense, removeExpense: repo.removeExpense }
}
