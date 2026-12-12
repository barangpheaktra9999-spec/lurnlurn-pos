import { useState } from 'react'
import Modal from './Modal'
import Icon from './Icon'
import QrView from './QrView'
import { useT } from '../i18n'
import { formatUsd } from '../utils/money'
import { safeUrl } from '../utils/account'

function CopyRow({ label, value }) {
  const { t } = useT()
  const [done, setDone] = useState(false)
  if (!value) return null
  async function copy() {
    let ok = false
    try {
      await navigator.clipboard.writeText(value)
      ok = true
    } catch {
      // older WebView: select a hidden text box and use the classic copy command
      const box = document.createElement('textarea')
      box.value = value
      box.style.cssText = 'position:fixed;opacity:0;left:-999px'
      document.body.appendChild(box)
      box.select()
      try { ok = document.execCommand('copy') } catch { ok = false }
      box.remove()
    }
    if (ok) { setDone(true); setTimeout(() => setDone(false), 1500) }
  }
  return (
    <div className="copyrow">
      <div className="grow"><div className="muted">{label}</div><b>{value}</b></div>
      <button className="chipbtn" onClick={copy}><Icon name="copy" size={15} /> {done ? t('copied') : t('copy')}</button>
    </div>
  )
}

// How to pay the service fee: amount, KHQR (if the company sent one), bank details, support contacts.
export default function PayFeeModal({ account, onClose }) {
  const { t } = useT()
  const { payment: p, support: s, plan } = account
  const tg = s.telegram ? safeUrl('https://t.me/' + s.telegram.replace(/^@/, '').replace(/[^\w]/g, '')) : ''
  let qr = null
  if (p.khqr) { try { qr = <QrView text={p.khqr} /> } catch { qr = null } }

  return (
    <Modal onClose={onClose}>
      <h2>{t('payFee')}</h2>
      <div className="fee-amount">{formatUsd(plan.priceCents)} <small>{plan.periodMonths === 1 ? t('perMonth') : `/ ${plan.periodMonths} ${t('months')}`}</small></div>
      {qr && (
        <>
          <div className="fee-qr">{qr}</div>
          <p className="muted center">{t('payScan')}</p>
        </>
      )}
      <h3 className="group-title">{t('payHow')}</h3>
      <CopyRow label={t('payBank')} value={p.bankName} />
      <CopyRow label={t('payName')} value={p.accountName} />
      <CopyRow label={t('payNumber')} value={p.accountNumber} />
      <CopyRow label={t('payRef')} value={p.reference || account.shopCode} />
      <p className="muted">{t('payAfter')}</p>
      <div className="row">
        {s.phone && <a className="btn ghost" href={'tel:' + s.phone.replace(/[^\d+]/g, '')}><Icon name="phone" size={18} /> {t('callSupport')}</a>}
        {tg && <a className="btn ghost" href={tg} target="_blank" rel="noopener noreferrer">Telegram</a>}
      </div>
      <p className="muted center">{t('neverBlock')}</p>
      <button className="btn primary wide" onClick={onClose}>{t('close')}</button>
    </Modal>
  )
}
