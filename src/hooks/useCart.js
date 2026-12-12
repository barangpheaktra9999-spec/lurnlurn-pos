import { useState } from 'react'
import { priceCart } from '../utils/pricing'

// The cart lives in memory (it is not saved until the sale is confirmed).
// Each line keeps a COPY of name and price, so later edits never change it.
// maxQty is a copy of the stock at the time of adding (null = not tracked).
export function useCart() {
  const [lines, setLines] = useState([]) // [{productId, name, priceCents, qty, maxQty, discount}]
  const [billDiscount, setBillDiscount] = useState(null)

  function add(product) {
    setLines((prev) => {
      const found = prev.find((l) => l.productId === product.id)
      const max = product.stock ?? null
      if (found) {
        if (max !== null && found.qty >= max) return prev
        return prev.map((l) => (l === found ? { ...l, qty: l.qty + 1 } : l))
      }
      if (max !== null && max < 1) return prev
      return [...prev, { productId: product.id, name: product.name, priceCents: product.priceCents, image: product.image, qty: 1, maxQty: max, discount: null }]
    })
  }

  function change(productId, delta) {
    setLines((prev) =>
      prev
        .map((l) => {
          if (l.productId !== productId) return l
          const qty = l.qty + delta
          return l.maxQty !== null && qty > l.maxQty ? l : { ...l, qty }
        })
        .filter((l) => l.qty > 0),
    )
  }

  const setDiscount = (productId, discount) =>
    setLines((prev) => prev.map((l) => (l.productId === productId ? { ...l, discount } : l)))

  const clear = () => {
    setLines([])
    setBillDiscount(null)
  }

  const priced = priceCart(lines, billDiscount)
  const qtyOf = (id) => lines.find((l) => l.productId === id)?.qty ?? 0

  return { lines, priced, totalCents: priced.totalCents, billDiscount, setBillDiscount, setDiscount, add, change, clear, qtyOf }
}
