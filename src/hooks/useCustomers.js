import { useEffect, useState } from 'react'
import * as repo from '../db/customerRepo'

// Live list of customers + actions.
export function useCustomers() {
  const [customers, setCustomers] = useState([])
  useEffect(() => repo.watchCustomers(setCustomers), [])
  const owed = customers.reduce((n, c) => n + c.balanceCents, 0)
  return {
    customers, owedCents: owed,
    addCustomer: repo.addCustomer, updateCustomer: repo.updateCustomer, removeCustomer: repo.removeCustomer,
    receivePayment: repo.receivePayment, adjustPoints: repo.adjustPoints,
  }
}

// Movements (credit, payments, points) of one customer, newest first.
export function useCustomerTx(customerId) {
  const [tx, setTx] = useState([])
  useEffect(() => (customerId ? repo.watchCustomerTx(customerId, setTx) : undefined), [customerId])
  return tx
}
