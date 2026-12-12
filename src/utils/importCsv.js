// Bulk import of products from a CSV file (Excel can "Save as CSV").
// Columns (any order, case-insensitive): name, price, cost, stock, barcode, category, supplier, expiry
import { parseCents } from './money.js'

// Reads CSV text into rows of cells. Handles "quoted, cells", "" quotes, , ; or tab separators and a BOM.
export function parseCsv(text) {
  const t = String(text).replace(/^﻿/, '')
  const first = t.split(/\r?\n/, 1)[0] || ''
  const sep = [',', ';', '\t'].map((c) => [c, first.split(c).length]).sort((a, b) => b[1] - a[1])[0][0]
  const rows = []
  let row = [], cell = '', quoted = false
  for (let i = 0; i < t.length; i++) {
    const ch = t[i]
    if (quoted) {
      if (ch === '"' && t[i + 1] === '"') { cell += '"'; i++ } else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === sep) { row.push(cell); cell = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && t[i + 1] === '\n') i++
      row.push(cell); cell = ''
      if (row.some((c) => c.trim() !== '')) rows.push(row)
      row = []
    } else cell += ch
  }
  row.push(cell)
  if (row.some((c) => c.trim() !== '')) rows.push(row)
  return rows
}

const ALIASES = {
  name: ['name', 'product', 'item', 'ឈ្មោះ', 'ផលិតផល'],
  price: ['price', 'selling price', 'តម្លៃ', 'តម្លៃលក់'],
  cost: ['cost', 'cost price', 'តម្លៃដើម'],
  stock: ['stock', 'qty', 'quantity', 'ស្តុក'],
  barcode: ['barcode', 'code', 'sku', 'បាកូដ'],
  category: ['category', 'ប្រភេទ'],
  supplier: ['supplier', 'អ្នកផ្គត់ផ្គង់'],
  expiry: ['expiry', 'expires', 'expiry date', 'កាលបរិច្ឆេទផុតកំណត់'],
}
const MAX_ROWS = 5000

// Turns rows into products. Returns { products, errors:[{line, reason}], skipped } (skipped = already existing).
export function rowsToProducts(rows, existing = []) {
  if (rows.length < 2) return { products: [], errors: [{ line: 1, reason: 'empty' }], skipped: 0 }
  const head = rows[0].map((h) => h.trim().toLowerCase())
  const col = {}
  Object.entries(ALIASES).forEach(([key, names]) => { col[key] = head.findIndex((h) => names.includes(h)) })
  if (col.name < 0 || col.price < 0) return { products: [], errors: [{ line: 1, reason: 'header' }], skipped: 0 }

  const seen = new Set(existing.flatMap((p) => [p.barcode && 'b:' + p.barcode, 'n:' + p.name.toLowerCase()].filter(Boolean)))
  const products = [], errors = []
  let skipped = 0
  rows.slice(1, MAX_ROWS + 1).forEach((r, i) => {
    const line = i + 2
    const get = (k) => (col[k] >= 0 ? (r[col[k]] ?? '').trim() : '')
    const name = get('name').slice(0, 80)
    const price = parseCents(get('price').replace(/^\$/, ''))
    if (!name) return errors.push({ line, reason: 'name' })
    if (price === null) return errors.push({ line, reason: 'price' })
    const costText = get('cost').replace(/^\$/, '')
    const cost = costText === '' ? undefined : parseCents(costText)
    if (cost === null) return errors.push({ line, reason: 'cost' })
    const stockText = get('stock')
    const stock = stockText === '' ? null : /^\d{1,7}$/.test(stockText) ? Number(stockText) : NaN
    if (Number.isNaN(stock)) return errors.push({ line, reason: 'stock' })
    const barcode = get('barcode').replace(/\s/g, '').slice(0, 40)
    const expiry = /^\d{4}-\d{2}-\d{2}$/.test(get('expiry')) ? get('expiry') : ''
    const keys = [barcode && 'b:' + barcode, 'n:' + name.toLowerCase()].filter(Boolean)
    if (keys.some((k) => seen.has(k))) { skipped++; return }
    keys.forEach((k) => seen.add(k))
    products.push({
      name, priceCents: price, costCents: cost, stock, barcode, category: get('category').slice(0, 30),
      supplier: get('supplier').slice(0, 60), expiresAt: expiry,
    })
  })
  if (rows.length - 1 > MAX_ROWS) errors.push({ line: MAX_ROWS + 2, reason: 'toomany' })
  return { products, errors, skipped }
}
