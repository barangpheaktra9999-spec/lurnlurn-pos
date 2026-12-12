import { useState } from 'react'
import Modal from './Modal'
import EmptyState from './EmptyState'
import { useT } from '../i18n'
import { useStockIns } from '../hooks/useStockIns'
import { expiryState } from '../utils/expiry'
import { formatUsd } from '../utils/money'

// Three small helpers for stock: what is expiring, what to buy, and what came in.
export default function StockToolsModal({ products, settings, onClose }) {
  const { t } = useT()
  const [tab, setTab] = useState('expiry')
  const log = useStockIns()

  const expiring = products
    .map((p) => ({ p, e: expiryState(p.expiresAt) }))
    .filter((x) => x.e.state === 'expired' || x.e.state === 'soon')
    .sort((a, b) => (a.e.state === b.e.state ? a.e.days - b.e.days : a.e.state === 'expired' ? -1 : 1))
  const toBuy = products.filter((p) => p.stock != null && p.stock <= settings.lowStockAt)
    .sort((a, b) => (a.supplier || '').localeCompare(b.supplier || '') || a.stock - b.stock)

  async function shareList() {
    const text = toBuy.map((p) => `• ${p.name}${p.supplier ? ` (${p.supplier})` : ''} — ${t('stock')} ${p.stock}`).join('\n')
    if (navigator.share) { try { await navigator.share({ text }) } catch { /* cancelled */ } }
    else await navigator.clipboard?.writeText(text)
  }

  return (
    <Modal onClose={onClose}>
      <h2>{t('stockTools')}</h2>
      <div className="seg">
        {[['expiry', t('expiringSoon')], ['buy', t('shoppingList')], ['log', t('restockLog')]].map(([k, l]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      <div className="inbox">
        {tab === 'expiry' && (expiring.length === 0 ? <EmptyState icon="check" title={t('expiringSoon') + ': 0'} /> : expiring.map(({ p, e }) => (
          <div className="txrow" key={p.id}>
            <span>{p.name} <em className="muted">{p.expiresAt}</em></span>
            <b className={e.state === 'expired' ? 'err' : ''}>{e.state === 'expired' ? t('expiredTag') : `${e.days} ${t('daysLeft')}`}</b>
          </div>
        )))}
        {tab === 'buy' && (toBuy.length === 0 ? <EmptyState icon="check" title={t('shoppingEmpty')} /> : (
          <>
            {toBuy.map((p) => (
              <div className="txrow" key={p.id}>
                <span>{p.name} {p.supplier && <em className="muted">{p.supplier}</em>}</span>
                <b>{t('stock')} {p.stock}{p.costCents != null && ` · ${formatUsd(p.costCents)}`}</b>
              </div>
            ))}
            <button className="btn ghost wide" onClick={shareList}>{t('shoppingShare')}</button>
          </>
        ))}
        {tab === 'log' && (log.length === 0 ? <EmptyState icon="box" title={t('noRestocks')} /> : log.map((r) => (
          <div className="txrow" key={r.id}>
            <span>{r.name} <em className="muted">{new Date(r.createdAt).toLocaleDateString('en-GB')}{r.supplier && ` · ${r.supplier}`}</em></span>
            <b>+{r.qty}</b>
          </div>
        )))}
      </div>
      <button className="btn ghost wide" onClick={onClose}>{t('close')}</button>
    </Modal>
  )
}
