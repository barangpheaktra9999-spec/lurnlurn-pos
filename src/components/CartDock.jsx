import { useState } from 'react'
import { useT } from '../i18n'
import Icon from './Icon'
import Toggle from './Toggle'
import { Avatar } from './Avatar'
import { formatUsd, formatRiel } from '../utils/money'

const discountLabel = (d) => (d.type === 'percent' ? `-${d.value}%` : `-${formatUsd(d.value)}`)

// Bottom dock: a slim bar (items, total, Pay) that expands into the full cart.
export default function CartDock({ cart, rate, settings, onPay, onLineDiscount, onBillDiscount, onCustomer, onHold }) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const { priced } = cart
  const count = cart.lines.reduce((n, l) => n + l.qty, 0)
  const expanded = open && count > 0
  const c = cart.customer

  return (
    <div className={'dock' + (expanded ? ' open' : '')}>
      {expanded && (
        <div className="dock-panel">
          <div className="dock-head">
            <h3>{t('cart')} <span className="muted">· {count} {t('itemsCount')}</span></h3>
            <div className="dock-head-actions">
              <button className="icon-btn sm" aria-label={t('holdBill')} onClick={() => { onHold(); setOpen(false) }}>
                <Icon name="pause" size={18} />
              </button>
              <button className="icon-btn sm danger" aria-label={t('clear')} onClick={() => { cart.clear(); setOpen(false) }}>
                <Icon name="trash" size={18} />
              </button>
            </div>
          </div>
          <div className="dock-lines">
            {priced.lines.map((l) => (
              <div className="line" key={l.key}>
                <Avatar name={l.name} src={l.image} size={40} />
                <div className="line-info">
                  <div className="line-name">{l.name}</div>
                  <div className="line-sub">
                    {formatUsd(l.priceCents)} {l.discount && <em className="tag gold">{discountLabel(l.discount)}</em>}
                  </div>
                </div>
                <div className="line-total">{formatUsd(l.totalCents)}</div>
                <div className="line-ctrl">
                  <button className={'icon-btn sm' + (l.discount ? ' active' : '')} aria-label={t('discount')} onClick={() => onLineDiscount(l.key)}>
                    <Icon name="percent" size={16} />
                  </button>
                  <div className="qty">
                    <button aria-label="-" onClick={() => cart.change(l.key, -1)}><Icon name="minus" size={16} strokeWidth={2.4} /></button>
                    <i>{l.qty}</i>
                    <button aria-label="+" onClick={() => cart.change(l.key, 1)}><Icon name="plus" size={16} strokeWidth={2.4} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="dock-sums">
            <div className="chiprow">
              <button className={'chip' + (c ? ' on' : '')} onClick={onCustomer}>
                <Icon name="users" size={16} /> {c ? c.name : t('customer')}
                {c && settings.loyaltyOn && c.points > 0 && <em className="tag gold">{c.points} {t('points')}</em>}
              </button>
              <button className="chip" onClick={onBillDiscount}>
                <Icon name="tag" size={16} /> {t('billDiscount')} {cart.billDiscount && <em className="tag gold">{discountLabel(cart.billDiscount)}</em>}
              </button>
            </div>
            {cart.spendable.points > 0 && (
              <div className="redeem">
                <span>{t('usePoints')} <b>{cart.spendable.points}</b> ({formatUsd(cart.spendable.cents)})</span>
                <Toggle on={cart.useRedeem} label={t('usePoints')} onChange={cart.setUseRedeem} />
              </div>
            )}
            {(priced.discountCents > 0 || priced.redeemCents > 0 || priced.vatMode !== 'off') && (
              <div className="sumrows col">
                {priced.discountCents > 0 && <span>{t('subtotal')} <b>{formatUsd(priced.grossCents)}</b></span>}
                {priced.discountCents > 0 && <span className="save">{t('discount')} <b>-{formatUsd(priced.discountCents)}</b></span>}
                {priced.redeemCents > 0 && <span className="save">{t('points')} <b>-{formatUsd(priced.redeemCents)}</b></span>}
                {priced.vatMode !== 'off' && (
                  <span>VAT {settings.vatPercent}%{priced.vatMode === 'included' ? ` (${t('vatIncluded')})` : ''} <b>{formatUsd(priced.vatCents)}</b></span>
                )}
              </div>
            )}
            {cart.earned > 0 && <p className="muted">+{cart.earned} {t('points')}</p>}
          </div>
        </div>
      )}

      <div className="dock-bar">
        <button className="dock-sum" disabled={count === 0} onClick={() => setOpen(!open)} aria-expanded={expanded} aria-label={t('cart')}>
          <span className="dock-icon">
            <Icon name="cart" size={24} />
            {count > 0 && <b key={count} className="dock-count">{count}</b>}
          </span>
          <span className="dock-total">
            <span className="lbl">{count ? `${count} ${t('itemsCount')}` : t('total')}</span>
            <span className="usd">{formatUsd(cart.totalCents)}</span>
          </span>
          <span className="dock-khr">{formatRiel(cart.totalCents, rate)}</span>
          {count > 0 && <Icon name={expanded ? 'chevronDown' : 'chevronUp'} size={18} className="dock-chev" />}
        </button>
        <button className="btn primary pay" disabled={!cart.totalCents && !(count > 0 && cart.priced.redeemCents > 0)} onClick={onPay}>
          {t('pay')} <Icon name="arrowRight" size={20} />
        </button>
      </div>
    </div>
  )
}
