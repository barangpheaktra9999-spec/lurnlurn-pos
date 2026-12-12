import { useState } from 'react'
import { usePrinter } from '../hooks/usePrinter'
import { playSuccess } from '../utils/sound'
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
export default function PayModal({ totalCents, settings, customer, onSave, onClose }) {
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
  // split: the typed cash is part of the bill, the rest is paid by KHQR. credit: the typed amount is paid now, the rest is owed.
  const part = cashText === '' ? 0 : cash
  const partOk = part !== null && part > 0 && part < totalCents
  const creditOk = !!customer && part !== null && part >= 0 && part < totalCents
  const qrCents = method === 'split' ? totalCents - (partOk ? part : 0) : totalCents
  const canPay = method === 'cash' ? enough
    : method === 'khqr' ? khqrReady
    : method === 'split' ? khqrReady && partOk
    : creditOk

  const payload = khqrReady && (method === 'khqr' || (method === 'split' && partOk))
    ? buildKhqr({
        bakongId: settings.bakongId.trim(),
        merchantName: settings.merchantName.trim() || settings.shopName,
        city: settings.merchantCity,
        currency,
        amount: currency === 'USD' ? (qrCents / 100).toFixed(2) : String(centsToRiel(qrCents, rate)),
      })
    : null

  // what to save for each way of paying
  function paymentInfo() {
    if (method === 'khqr') return { method, cashCents: totalCents, changeCents: 0 }
    if (method === 'split') return { method, cashCents: part, changeCents: 0, payments: [{ method: 'cash', cents: part }, { method: 'khqr', cents: totalCents - part }] }
    if (method === 'credit') return { method, cashCents: part, changeCents: 0, creditCents: totalCents - part, payments: [{ method: 'cash', cents: part }, { method: 'credit', cents: totalCents - part }] }
    return { method, cashCents: cash, changeCents: cash - totalCents }
  }

  async function confirm() {
    if (busy || !canPay) return
    setBusy(true)
    setError(false)
    try {
      // We only show "saved" AFTER the database write finished.
      const sale = await onSave(paymentInfo())
      setDone(sale)
      if (settings.sound) playSuccess() // only after the database write finished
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
          {done.method === 'credit' && (
            <div className="change big"><span>{t('owedNow')}</span><b>{formatUsd(done.creditCents)}</b></div>
          )}
          {done.pointsEarned > 0 && <p className="okmsg center">+{done.pointsEarned} {t('points')}</p>}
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
        <button className={method === 'split' ? 'on' : ''} onClick={() => { setMethod('split'); setCashText('') }}><Icon name="layers" size={18} /> {t('paySplit')}</button>
        <button className={method === 'credit' ? 'on' : ''} onClick={() => { setMethod('credit'); setCashText('') }}><Icon name="wallet" size={18} /> {t('payCredit')}</button>
      </div>

      {method === 'cash' && (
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
      )}
      {method === 'khqr' && (khqrReady ? (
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
      ))}
      {(method === 'split' || method === 'credit') && (
        <>
          {method === 'credit' && !customer && <p className="err center">{t('creditNeedCustomer')}</p>}
          {method === 'credit' && customer && <p className="center"><b>{customer.name}</b></p>}
          <div className="received">
            <div className="muted">{method === 'split' ? t('splitCash') : t('creditPaidNow')}</div>
            <div className="received-amt">${cashText || '0'}</div>
            <div className="received-sub">
              {method === 'split'
                ? <>{t('splitRest')} <b>{formatUsd(qrCents)}</b></>
                : <>{t('creditLeft')} <b>{formatUsd(totalCents - (part ?? 0))}</b></>}
            </div>
          </div>
          <Numpad decimal onKey={(k) => setCashText((v) => applyKey(v, k, { decimal: true }))} onEnter={confirm} />
          {method === 'split' && (khqrReady ? (partOk && (
            <>
              <div className="seg small">
                <button className={currency === 'USD' ? 'on' : ''} onClick={() => setCurrency('USD')}>USD</button>
                <button className={currency === 'KHR' ? 'on' : ''} onClick={() => setCurrency('KHR')}>KHR</button>
              </div>
              <QrView text={payload} />
            </>
          )) : <p className="err center">{t('khqrNeedSetup')}</p>)}
        </>
      )}

      {error && <p className="err center">{t('saveError')}</p>}
      <div className="row pay-actions">
        <button className="btn ghost" style={{ flex: 0.45 }} onClick={onClose}>{t('cancel')}</button>
        <button className="btn primary" disabled={busy || !canPay} onClick={confirm}>
          <Icon name="check" size={20} strokeWidth={2.4} /> {method === 'cash' || method === 'credit' ? t('confirmSale') : t('khqrPaid')}
        </button>
      </div>
    </Modal>
  )
}
