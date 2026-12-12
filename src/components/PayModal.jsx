import { useState } from 'react'
import { usePrinter } from '../hooks/usePrinter'
import Modal from './Modal'
import QrView from './QrView'
import ReceiptModal from './ReceiptModal'
import Numpad from './Numpad'
import Icon from './Icon'
import { useT } from '../i18n'
import { formatUsd, formatRiel, centsToRiel, parseCents, centsToInput } from '../utils/money'
import { buildKhqr } from '../utils/khqr'
import { shopInfo } from '../utils/receipt'
import { applyKey, cashSuggestions } from '../utils/keypad'

// Step 1: choose Cash or KHQR and confirm. Step 2: sale saved (+ receipt).
export default function PayModal({ totalCents, settings, onSave, onClose }) {
  const { t } = useT()
  const rate = settings.rate
  const [method, setMethod] = useState('cash')
  const [currency, setCurrency] = useState('USD')
  const [cashText, setCashText] = useState('')
  const [done, setDone] = useState(null) // the saved sale
  const [showReceipt, setShowReceipt] = useState(false)
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState(false)
  const printer = usePrinter(settings)

  const cash = parseCents(cashText)
  const enough = cash !== null && cash >= totalCents
  const khqrReady = settings.bakongId.trim() !== ''

  const payload = khqrReady && method === 'khqr'
    ? buildKhqr({
        bakongId: settings.bakongId.trim(),
        merchantName: settings.merchantName.trim() || settings.shopName,
        city: settings.merchantCity,
        currency,
        amount: currency === 'USD' ? (totalCents / 100).toFixed(2) : String(centsToRiel(totalCents, rate)),
      })
    : null

  async function confirm() {
    if (busy || (method === 'cash' ? !enough : !khqrReady)) return
    setBusy(true)
    setError(false)
    try {
      // We only show "saved" AFTER the database write finished.
      const sale = await onSave(method === 'khqr' ? { method, cashCents: totalCents } : { method, cashCents: cash })
      setDone(sale)
      // The sale is already saved. Printing is a bonus: a printer problem can never lose a sale.
      if (settings.autoPrint && settings.printerAddress) printer.print(sale, shopInfo(settings))
    } catch (e) {
      console.error(e)
      setError(true)
    }
    setBusy(false)
  }

  if (done) {
    return (
      <Modal>
        <div className="success">
          <div className="success-art">
            <span className="pulse" />
            <svg viewBox="0 0 64 64" width="84" height="84">
              <circle className="ring" cx="32" cy="32" r="28" />
              <path className="tickpath" d="M19 33l9 9 17-19" />
            </svg>
          </div>
          <h2>{t('saved')}</h2>
          <div className="success-amount">{formatUsd(done.totalCents)} <small>{formatRiel(done.totalCents, rate)}</small></div>
          {done.method === 'cash' && (
            <div className="change big">
              <span>{t('change')}</span>
              <b>{formatUsd(done.changeCents)} <small>{formatRiel(done.changeCents, rate)}</small></b>
            </div>
          )}
          {printer.status === 'printing' && <p className="muted center">{t('printing')}</p>}
          {printer.status === 'ok' && <p className="okmsg center">{t('printed')}</p>}
          {printer.status === 'error' && <p className="err center">{t(printer.errKey)}</p>}
          <div className="row">
            <button className="btn ghost" onClick={() => setShowReceipt(true)}><Icon name="receipt" size={20} /> {t('receipt')}</button>
            <button className="btn primary" onClick={onClose}>{t('newSale')}</button>
          </div>
        </div>
        {showReceipt && <ReceiptModal sale={done} rate={rate} settings={settings} shop={shopInfo(settings)} onClose={() => setShowReceipt(false)} />}
      </Modal>
    )
  }

  const suggestions = cashSuggestions(totalCents)
  return (
    <Modal onClose={onClose}>
      <div className="pay-head">
        <div>
          <div className="muted">{t('total')}</div>
          <div className="pay-total">{formatUsd(totalCents)}</div>
        </div>
        <div className="pay-khr">{formatRiel(totalCents, rate)}</div>
      </div>

      <div className="seg">
        <button className={method === 'cash' ? 'on' : ''} onClick={() => setMethod('cash')}><Icon name="cash" size={18} /> {t('payCash')}</button>
        <button className={method === 'khqr' ? 'on' : ''} onClick={() => setMethod('khqr')}><Icon name="qr" size={18} /> {t('payKhqr')}</button>
      </div>

      {method === 'cash' ? (
        <>
          <div className={'received' + (cash !== null && cashText ? (enough ? ' ok' : ' short') : '')}>
            <div className="muted">{t('received')}</div>
            <div className="received-amt">${cashText || '0'}</div>
            <div className="received-sub">
              {cashText && cash !== null
                ? enough
                  ? <>{t('change')} <b>{formatUsd(cash - totalCents)}</b> · {formatRiel(cash - totalCents, rate)}</>
                  : <>{t('notEnough')} · −{formatUsd(totalCents - cash)}</>
                : ' '}
            </div>
          </div>
          <div className="quick">
            <button onClick={() => setCashText(centsToInput(totalCents))}>{t('exact')}</button>
            {suggestions.map((v) => (
              <button key={v} onClick={() => setCashText(centsToInput(v).replace(/\.00$/, ''))}>${v / 100}</button>
            ))}
          </div>
          <Numpad decimal onKey={(k) => setCashText((v) => applyKey(v, k, { decimal: true }))} onEnter={confirm} />
        </>
      ) : khqrReady ? (
        <>
          <div className="seg small">
            <button className={currency === 'USD' ? 'on' : ''} onClick={() => setCurrency('USD')}>USD</button>
            <button className={currency === 'KHR' ? 'on' : ''} onClick={() => setCurrency('KHR')}>KHR</button>
          </div>
          <QrView text={payload} />
          <p className="muted center">{t('khqrHint')}</p>
        </>
      ) : (
        <p className="err center">{t('khqrNeedSetup')}</p>
      )}

      {error && <p className="err center">{t('saveError')}</p>}
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn ghost" style={{ flex: 0.45 }} onClick={onClose}>{t('cancel')}</button>
        <button className="btn primary" disabled={busy || (method === 'cash' ? !enough : !khqrReady)} onClick={confirm}>
          <Icon name="check" size={20} strokeWidth={2.4} /> {method === 'cash' ? t('confirmSale') : t('khqrPaid')}
        </button>
      </div>
    </Modal>
  )
}
