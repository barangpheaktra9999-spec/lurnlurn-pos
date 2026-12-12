import { useState } from 'react'
import Modal from './Modal'
import Numpad from './Numpad'
import { useT } from '../i18n'
import { parseCents } from '../utils/money'
import { applyKey } from '../utils/keypad'

// Sell something that is not in the product list: type an amount (and a name if you want).
export default function QuickSellModal({ onAdd, onClose }) {
  const { t } = useT()
  const [amount, setAmount] = useState('')
  const [name, setName] = useState('')
  const cents = parseCents(amount)
  const ok = cents !== null && cents > 0

  return (
    <Modal onClose={onClose}>
      <h2>{t('quickSell')}</h2>
      <input className="field" value={name} maxLength={40} placeholder={t('quickName')} onChange={(e) => setName(e.target.value)} aria-label={t('quickName')} />
      <div className="received"><div className="muted">{t('price')}</div><div className="received-amt">${amount || '0'}</div></div>
      <Numpad decimal onKey={(k) => setAmount((v) => applyKey(v, k, { decimal: true }))} onEnter={() => ok && onAdd({ name: name.trim(), priceCents: cents })} />
      <div className="row">
        <button className="btn ghost" onClick={onClose}>{t('cancel')}</button>
        <button className="btn primary" disabled={!ok} onClick={() => onAdd({ name: name.trim(), priceCents: cents })}>{t('addToCart')}</button>
      </div>
    </Modal>
  )
}
