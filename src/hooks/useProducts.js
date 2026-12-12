import { useEffect, useState } from 'react'
import * as repo from '../db/productRepo'

// Live list of products + add/update/remove actions.
export function useProducts() {
  const [products, setProducts] = useState([])
  useEffect(() => repo.watchProducts(setProducts), [])
  return {
    products,
    addProduct: repo.addProduct,
    updateProduct: repo.updateProduct,
    removeProduct: repo.deleteProduct,
    restock: repo.restock,
    importProducts: repo.importProducts,
  }
}
