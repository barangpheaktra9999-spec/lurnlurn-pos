import { liveQuery } from 'dexie'
import { db } from './db'

// stock: number or null (null = not tracked). barcode / image: string or undefined.
// image is a small JPEG data URL (see utils/image.js).
function clean({ name, priceCents, stock, barcode, image, category }) {
  return { name, priceCents, stock: stock ?? null, barcode: barcode || undefined, image: image || undefined, category: category || undefined }
}

export function watchProducts(onChange) {
  const sub = liveQuery(() => db.products.orderBy('createdAt').toArray()).subscribe({
    next: onChange,
    error: (e) => console.error(e),
  })
  return () => sub.unsubscribe()
}

export function addProduct(data) {
  const row = { ...clean(data), createdAt: Date.now() }
  if (!row.barcode) delete row.barcode
  if (!row.image) delete row.image
  if (!row.category) delete row.category
  return db.products.add(row)
}

export async function updateProduct(id, data) {
  const old = await db.products.get(id)
  const next = { ...old, ...clean(data) }
  if (!next.barcode) delete next.barcode
  if (!next.image) delete next.image
  if (!next.category) delete next.category
  await db.products.put(next)
}

export function deleteProduct(id) {
  return db.products.delete(id)
}
