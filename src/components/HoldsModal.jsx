import { askConfirm } from '../utils/dialog'
import Modal from './Modal'
import Icon from './Icon'
import EmptyState from './EmptyState'
import { useT } from '../i18n'
import { formatUsd } from '../utils/money'
import { priceCart } from '../utils/pricing'

// Bills that were put on hold: bring one back, or throw it away.
export default function HoldsModal({ holds, cartEmpty, onRecall, onRemove, onClose }) {
  const { t } = useT()
  return (
    <Modal onClose={onClose}>
      <h2>{t('heldBills')}</h2>
      {!cartEmpty && holds.length > 0 && <p className="muted">{t('holdCartFirst')}</p>}
      {holds.length === 0 && <EmptyState icon="receipt" title={t('noHolds')} />}
      <div className="inbox">
        {holds.map((h) => {
          const total = priceCart(h.lines, h.billDiscount).totalCents
          const qty = h.lines.reduce((n, l) => n + l.qty, 0)
          return (
            <div className="msg" key={h.id}>
              <span className="msg-ico"><Icon name="receipt" size={20} /></span>
              <div className="msg-main">
                <div className="msg-top"><b>{h.label || `#${h.id}`}</b><span className="muted">{new Date(h.createdAt).toTimeString().slice(0, 5)}</span></div>
                <p>{qty} {t('itemsCount')} · {formatUsd(total)}</p>
                <div className="msg-actions">
                  <button className="chipbtn" disabled={!cartEmpty} onClick={() => onRecall(h)}>{t('recall')}</button>
                  <button className="chipbtn" onClick={async () => (await askConfirm(t('removeHoldConfirm'), { danger: true, okKey: 'remove' })) && onRemove(h.id)}>{t('remove')}</button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
      <button className="btn ghost wide" onClick={onClose}>{t('close')}</button>
    </Modal>
  )
}
