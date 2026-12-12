import { useState } from 'react'
import Modal from './Modal'
import { useT } from '../i18n'
import { formatUsd, parseCents } from '../utils/money'
import Icon from './Icon'

// Open a shift: ask for the cash already in the drawer.
export function OpenShiftCard({ onOpen }) {
  const { t } = useT()
  const [text, setText] = useState('')
  const cents = text.trim() === '' ? 0 : parseCents(text)
  return (
    <div className="screen-body pad center-card">
      <div className="open-card">
        <div className="open-ico"><Icon name="store" size={34} strokeWidth={1.6} /></div>
        <h2>{t('openShift')}</h2>
        <p className="muted">{t('shiftNeeded')}</p>
        <label htmlFor="open-cash">{t('openingCash')}</label>
        <input id="open-cash" className="field big-field" inputMode="decimal" placeholder="0.00" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn primary wide" disabled={cents === null} onClick={() => onOpen(cents)}><Icon name="clock" size={19} /> {t('openShift')}</button>
      </div>
    </div>
  )
}

// Close a shift: count the drawer cash.
export function CloseShiftModal({ onClose, onSubmit }) {
  const { t } = useT()
  const [text, setText] = useState('')
  const cents = parseCents(text)
  return (
    <Modal onClose={onClose}>
      <h2>{t('closeShift')}</h2>
      <label htmlFor="count-cash">{t('countedCash')}</label>
      <input id="count-cash" className="field" inputMode="decimal" autoFocus value={text} onChange={(e) => setText(e.target.value)} />
      <div className="row" style={{ marginTop: 14 }}>
        <button className="btn ghost" onClick={onClose}>{t('cancel')}</button>
        <button className="btn primary" disabled={cents === null} onClick={() => onSubmit(cents)}>{t('closeShift')}</button>
      </div>
    </Modal>
  )
}

// Shows expected vs counted cash after the shift is closed.
export function ShiftSummaryModal({ summary, onClose }) {
  const { t } = useT()
  return (
    <Modal>
      <h2>{t('shiftClosed')}</h2>
      <div className="item col">
        <Row k={t('cashSales')} v={formatUsd(summary.cashSalesCents)} />
        <Row k={t('khqrSales')} v={formatUsd(summary.khqrSalesCents)} />
        <Row k={t('expectedCash')} v={formatUsd(summary.expectedCents)} />
        <Row k={t('countedCash')} v={formatUsd(summary.countedCents)} />
        <Row k={t('difference')} v={(summary.differenceCents > 0 ? '+' : '') + formatUsd(summary.differenceCents)} bold />
      </div>
      <button className="btn primary wide" onClick={onClose}>{t('close')}</button>
    </Modal>
  )
}

const Row = ({ k, v, bold }) => (
  <div className="kv" style={bold ? { fontWeight: 800 } : null}><span>{k}</span><span>{v}</span></div>
)
