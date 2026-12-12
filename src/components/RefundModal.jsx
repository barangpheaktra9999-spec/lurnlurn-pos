import { useState } from 'react'
import Modal from './Modal'
import { useT } from '../i18n'
import { formatUsd } from '../utils/money'
import { refundedQty, refundValue, planRefund } from '../utils/refund'

// Partial return: choose how many of each item come back. Stock goes up and the money is refunded.
export default function RefundModal({ sale, onRefund, onClose }) {
  const { t } = useT()
  const [qty, setQty] = useState({}) // item index -> qty
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)

  const picks = Object.entries(qty).map(([index, q]) => ({ index: Number(index), qty: q })).filter((p) => p.qty > 0)
  let total = 0
  try { total = picks.length ? planRefund(sale, picks).cents : 0 } catch { total = 0 }

  async function go() {
    setBusy(true); setError(false)
    try { await onRefund(picks); onClose() } catch (e) { console.error(e); setError(true); setBusy(false) }
  }

  return (
    <Modal onClose={onClose}>
      <h2>{t('refund')}</h2>
      <p className="muted">{t('refundItems')}</p>
      {sale.items.map((it, i) => {
        const left = it.qty - refundedQty(sale, i)
        const q = qty[i] || 0
        return (
          <div className="line" key={i}>
            <div className="line-info">
              <div className="line-name">{it.name}</div>
              <div className="line-sub">{formatUsd(refundValue(sale, i, 1))} × {left}{left < it.qty && <em className="tag gold">{it.qty - left} {t('alreadyRefunded')}</em>}</div>
            </div>
            <div className="qty">
              <button aria-label="-" disabled={q < 1} onClick={() => setQty({ ...qty, [i]: q - 1 })}>−</button>
              <i>{q}</i>
              <button aria-label="+" disabled={q >= left} onClick={() => setQty({ ...qty, [i]: q + 1 })}>+</button>
            </div>
          </div>
        )
      })}
      <div className="change big"><span>{t('refundTotal')}</span><b>{formatUsd(total)}</b></div>
      {error && <p className="err center">{t('saveError')}</p>}
      <div className="row">
        <button className="btn ghost" onClick={onClose}>{t('cancel')}</button>
        <button className="btn primary" disabled={busy || total <= 0} onClick={go}>{t('refundDo')}</button>
      </div>
    </Modal>
  )
}
