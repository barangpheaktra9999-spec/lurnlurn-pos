import { useState } from 'react'
import Modal from './Modal'
import { useT } from '../i18n'
import { parseCents, centsToInput } from '../utils/money'

// Stock came in: add the quantity, update the cost price and supplier, and write the restock log.
export default function RestockModal({ product, onSave, onClose }) {
  const { t } = useT()
  const [qty, setQty] = useState('')
  const [cost, setCost] = useState(product.costCents != null ? centsToInput(product.costCents) : '')
  const [supplier, setSupplier] = useState(product.supplier || '')
  const [bad, setBad] = useState(false)

  async function submit() {
    const n = /^\d{1,6}$/.test(qty.trim()) ? parseInt(qty, 10) : 0
    const costCents = cost.trim() === '' ? undefined : parseCents(cost)
    if (n < 1 || costCents === null) return setBad(true)
    await onSave({ productId: product.id, qty: n, costCents, supplier })
    onClose()
  }

  return (
    <Modal onClose={onClose}>
      <h2>{t('restock')}: {product.name}</h2>
      <label htmlFor="rq">{t('restockQty')}</label>
      <input id="rq" className="field" inputMode="numeric" autoFocus value={qty} onChange={(e) => setQty(e.target.value)} />
      <label htmlFor="rc">{t('costPrice')}</label>
      <input id="rc" className="field" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} />
      <label htmlFor="rs">{t('supplier')}</label>
      <input id="rs" className="field" maxLength={60} value={supplier} onChange={(e) => setSupplier(e.target.value)} />
      {bad && <p className="err">{t('invalidInput')}</p>}
      <div className="row">
        <button className="btn ghost" onClick={onClose}>{t('cancel')}</button>
        <button className="btn primary" onClick={submit}>{t('save')}</button>
      </div>
    </Modal>
  )
}
