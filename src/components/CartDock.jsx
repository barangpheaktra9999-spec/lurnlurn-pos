import { useState } from 'react'
import { useT } from '../i18n'
import Icon from './Icon'
import { Avatar } from './Avatar'
import { formatUsd, formatRiel } from '../utils/money'

const discountLabel = (d) => (d.type === 'percent' ? `-${d.value}%` : `-${formatUsd(d.value)}`)

// Bottom dock: a slim bar (items, total, Pay) that expands into the full cart.
export default function CartDock({ cart, rate, onPay, onLineDiscount, onBillDiscount }) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const { priced } = cart
  const count = cart.lines.reduce((n, l) => n + l.qty, 0)
  const expanded = open && count > 0

  return (
    <div className={'dock' + (expanded ? ' open' : '')}>
      {expanded && (
        <div className="dock-panel">
          <div className="dock-head">
            <h3>{t('cart')} <span className="muted">· {count} {t('itemsCount')}</span></h3>
            <button className="icon-btn sm danger" aria-label={t('clear')} onClick={() => { cart.clear(); setOpen(false) }}>
              <Icon name="trash" size={18} />
            </button>
          </div>
          <div className="dock-lines">
            {priced.lines.map((l) => (
              <div className="line" key={l.productId}>
                <Avatar name={l.name} src={l.image} size={40} />
                <div className="line-info">
                  <div className="line-name">{l.name}</div>
                  <div className="line-sub">
                    {formatUsd(l.priceCents)} {l.discount && <em className="tag gold">{discountLabel(l.discount)}</em>}
                  </div>
                </div>
                <div className="line-total">{formatUsd(l.totalCents)}</div>
                <div className="line-ctrl">
                  <button className={'icon-btn sm' + (l.discount ? ' active' : '')} aria-label={t('discount')} onClick={() => onLineDiscount(l.productId)}>
                    <Icon name="percent" size={16} />
                  </button>
                  <div className="qty">
                    <button aria-label="-" onClick={() => cart.change(l.productId, -1)}><Icon name="minus" size={16} strokeWidth={2.4} /></button>
                    <i>{l.qty}</i>
                    <button aria-label="+" onClick={() => cart.change(l.productId, 1)}><Icon name="plus" size={16} strokeWidth={2.4} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="dock-sums">
            <button className="chip" onClick={onBillDiscount}>
              <Icon name="tag" size={16} /> {t('billDiscount')} {cart.billDiscount && <em className="tag gold">{discountLabel(cart.billDiscount)}</em>}
            </button>
            {priced.discountCents > 0 && (
              <div className="sumrows">
                <span>{t('subtotal')} <b>{formatUsd(priced.grossCents)}</b></span>
                <span className="save">{t('discount')} <b>-{formatUsd(priced.discountCents)}</b></span>
              </div>
            )}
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
        <button className="btn primary pay" disabled={!cart.totalCents} onClick={onPay}>
          {t('pay')} <Icon name="arrowRight" size={20} />
        </button>
      </div>
    </div>
  )
}
