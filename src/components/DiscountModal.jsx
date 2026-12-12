import { useState } from 'react'
import Modal from './Modal'
import { useT } from '../i18n'
import { parseCents, centsToInput } from '../utils/money'

// Sets a discount (percent or fixed amount). Used for one item or the whole bill.
export default function DiscountModal({ title, current, onApply, onClose }) {
  const { t } = useT()
  const [type, setType] = useState(current?.type ?? 'percent')
  const [text, setText] = useState(
    current ? (current.type === 'percent' ? String(current.value) : centsToInput(current.value)) : '',
  )
  const [invalid, setInvalid] = useState(false)

  function apply() {
    let value
    if (type === 'percent') {
      value = /^\d{1,3}(\.\d)?$/.test(text.trim()) ? parseFloat(text) : null
      if (value !== null && value > 100) value = null
    } else {
      value = parseCents(text)
    }
    if (value === null || value <= 0) return setInvalid(true)
    onApply({ type, value })
  }

  return (
    <Modal onClose={onClose}>
      <h2>{title}</h2>
      <div className="seg">
        <button className={type === 'percent' ? 'on' : ''} onClick={() => setType('percent')}>{t('percent')}</button>
        <button className={type === 'amount' ? 'on' : ''} onClick={() => setType('amount')}>{t('amountUsd')}</button>
      </div>
      <input
        className="field" autoFocus inputMode="decimal" aria-label={t('discount')}
        value={text} onChange={(e) => setText(e.target.value)}
      />
      {invalid && <p className="err">{t('invalidInput')}</p>}
      <div className="row" style={{ marginTop: 14 }}>
        {current ? (
          <button className="btn danger" onClick={() => onApply(null)}>{t('removeDiscount')}</button>
        ) : (
          <button className="btn ghost" onClick={onClose}>{t('cancel')}</button>
        )}
        <button className="btn primary" onClick={apply}>{t('apply')}</button>
      </div>
    </Modal>
  )
}
