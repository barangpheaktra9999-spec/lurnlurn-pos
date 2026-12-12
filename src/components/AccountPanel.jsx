import { useState } from 'react'
import Icon from './Icon'
import PayFeeModal from './PayFeeModal'
import { useT } from '../i18n'
import { formatUsd } from '../utils/money'

// "Account & plan" card in Settings (owner only).
export default function AccountPanel({ accountApi }) {
  const { t } = useT()
  const { account, status } = accountApi
  const [paying, setPaying] = useState(false)

  if (!account) {
    return (
      <div className="group pad-in">
        <div className="acct-none">
          <span className="update-ico"><Icon name="crown" size={24} /></span>
          <div><b>{t('acctNone')}</b><p className="muted">{t('acctNoneHint')}</p></div>
        </div>
        <button className="btn ghost" onClick={accountApi.loadDemo}>{t('demoLoad')}</button>
      </div>
    )
  }

  const label = { active: t('acctActive'), soon: t('acctSoon'), grace: t('acctGrace'), overdue: t('acctOverdue') }[status.state]
  const late = status.state === 'grace' || status.state === 'overdue'
  const total = account.plan.periodMonths * 30
  const pct = late ? 0 : Math.max(4, Math.min(100, Math.round((status.days / total) * 100)))

  return (
    <div className="group pad-in">
      <div className="acct-head">
        <span className="update-ico"><Icon name="crown" size={24} /></span>
        <div className="grow">
          <div className="acct-plan">{account.plan.name}</div>
          <div className="muted">{t('shopCode')}: {account.shopCode || '-'}</div>
        </div>
        <span className={'acct-chip ' + status.state}>{label}</span>
      </div>

      <div className="acct-days">
        <b>{status.days}</b> <span>{late ? t('daysLateWord') : t('daysLeftWord')}</span>
      </div>
      <div className={'bar acct-bar ' + status.state}><i style={{ width: pct + '%' }} /></div>
      <div className="acct-meta">
        <span>{t('validUntil')}: <b>{new Date(account.expiresAt).toLocaleDateString('en-GB')}</b></span>
        <span>{t('feePerPeriod')}: <b>{formatUsd(account.plan.priceCents)}</b></span>
      </div>

      <button className={'btn ' + (status.state === 'active' ? 'ghost' : 'primary')} onClick={() => setPaying(true)}>
        <Icon name="wallet" size={18} /> {t('payFee')}
      </button>

      <h3 className="group-title tight">{t('payHistory')}</h3>
      {account.history.length === 0 && <p className="muted">{t('noHistory')}</p>}
      {account.history.map((h) => (
        <div className="hist" key={h.id}>
          <Icon name="check" size={16} />
          <span className="grow">{new Date(h.paidAt).toLocaleDateString('en-GB')} · {h.months} {h.months === 1 ? t('month') : t('months')}</span>
          <b>{formatUsd(h.amountCents)}</b>
        </div>
      ))}
      <button className="linkbtn acct-clear" onClick={accountApi.clearDemo}>{t('demoClear')}</button>
      {paying && <PayFeeModal account={account} onClose={() => setPaying(false)} />}
    </div>
  )
}
