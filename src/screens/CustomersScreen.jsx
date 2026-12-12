import { askConfirm } from '../utils/dialog'
import { useState } from 'react'
import { useT } from '../i18n'
import { formatUsd, parseCents, centsToInput } from '../utils/money'
import { useCustomerTx } from '../hooks/useCustomers'
import Icon from '../components/Icon'
import { Avatar } from '../components/Avatar'
import EmptyState from '../components/EmptyState'
import Modal from '../components/Modal'
import Numpad from '../components/Numpad'
import { applyKey } from '../utils/keypad'

const TX_LABEL = { credit: 'creditSale', payment: 'paymentIn', earn: 'earned', redeem: 'redeemed', refund: 'refunded', void: 'voidedTx', points: 'adjustPoints' }

// One customer: debt, points, history, receive a payment.
function CustomerSheet({ customer, user, api, onClose }) {
  const { t } = useT()
  const tx = useCustomerTx(customer.id)
  const [name, setName] = useState(customer.name)
  const [phone, setPhone] = useState(customer.phone)
  const [address, setAddress] = useState(customer.address || '')
  const [note, setNote] = useState(customer.note || '')
  const [paying, setPaying] = useState(false)
  const [amount, setAmount] = useState('')
  const [err, setErr] = useState('')
  const cents = parseCents(amount)

  async function saveInfo() {
    try { await api.updateCustomer(customer.id, { name, phone, address, note }); onClose() } catch { setErr(t('nameNeeded')) }
  }
  async function remove() {
    try {
      if (await askConfirm(t('confirmDeleteCustomer'), { danger: true, okKey: 'delete' })) { await api.removeCustomer(customer.id, user); onClose() }
    } catch { setErr(t('customerOwes')) }
  }

  if (paying) {
    return (
      <Modal onClose={() => setPaying(false)}>
        <h2>{t('receivePayment')}</h2>
        <div className="received">
          <div className="muted">{t('owes')} {formatUsd(customer.balanceCents)}</div>
          <div className="received-amt">${amount || '0'}</div>
        </div>
        <div className="quick"><button onClick={() => setAmount(centsToInput(customer.balanceCents))}>{t('paidAll')}</button></div>
        <Numpad decimal onKey={(k) => setAmount((v) => applyKey(v, k, { decimal: true }))} />
        <div className="row">
          <button className="btn ghost" onClick={() => setPaying(false)}>{t('cancel')}</button>
          <button className="btn primary" disabled={!cents || cents <= 0} onClick={async () => { await api.receivePayment(customer.id, cents, user); setPaying(false); setAmount('') }}>{t('save')}</button>
        </div>
      </Modal>
    )
  }

  return (
    <Modal onClose={onClose}>
      <h2>{customer.name}</h2>
      <div className="kpis">
        <div className="kpi"><Icon name="wallet" size={18} /><b>{formatUsd(customer.balanceCents)}</b><span>{t('owes')}</span></div>
        <div className="kpi"><Icon name="crown" size={18} /><b>{customer.points}</b><span>{t('points')}</span></div>
      </div>
      {customer.balanceCents > 0 && <button className="btn primary wide" onClick={() => setPaying(true)}>{t('receivePayment')}</button>}
      <label htmlFor="cn">{t('customerName')}</label>
      <input id="cn" className="field" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
      <label htmlFor="cp">{t('phoneNumber')}</label>
      <input id="cp" className="field" inputMode="tel" value={phone} maxLength={20} onChange={(e) => setPhone(e.target.value)} />
      <label htmlFor="ca">{t('address')}</label>
      <input id="ca" className="field" value={address} maxLength={120} onChange={(e) => setAddress(e.target.value)} />
      <label htmlFor="cm">{t('note')}</label>
      <input id="cm" className="field" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
      {err && <p className="err">{err}</p>}
      <div className="card-title" style={{ marginTop: 14 }}>{t('history')}</div>
      <div className="txlist">
        {tx.length === 0 && <p className="muted">-</p>}
        {tx.slice(0, 30).map((x) => (
          <div className="txrow" key={x.id}>
            <span>{t(TX_LABEL[x.type] || 'history')} <em className="muted">{new Date(x.createdAt).toLocaleDateString('en-GB')}</em></span>
            <b className={x.cents < 0 || x.type === 'payment' ? 'okmsg' : ''}>{x.cents != null ? formatUsd(Math.abs(x.cents)) : `${x.points > 0 ? '+' : ''}${x.points}`}</b>
          </div>
        ))}
      </div>
      <div className="row" style={{ marginTop: 14 }}>
        <button className="btn danger" onClick={remove}>{t('delete')}</button>
        <button className="btn primary" onClick={saveInfo}>{t('save')}</button>
      </div>
    </Modal>
  )
}

export default function CustomersScreen({ api, user }) {
  const { t } = useT()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')

  const list = api.customers.filter((c) => !q.trim() || c.name.toLowerCase().includes(q.trim().toLowerCase()) || c.phone.includes(q.trim()))
  const openCustomer = open && api.customers.find((c) => c.id === open)

  async function create() {
    try {
      await api.addCustomer({ name, phone, address, note })
      setAdding(false); setName(''); setPhone(''); setAddress(''); setNote(''); setErr('')
    } catch { setErr(t('nameNeeded')) }
  }

  return (
    <>
      <div className="toolbar">
        <label className="search">
          <Icon name="search" size={19} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search2')} aria-label={t('search2')} />
        </label>
        <span className="count-pill">{api.customers.length}</span>
      </div>
      {api.owedCents > 0 && <div className="metabar"><span className="pill warn"><Icon name="wallet" size={14} /> {t('totalOwed')}: {formatUsd(api.owedCents)}</span></div>}
      <div className="screen-body pad">
        {api.customers.length === 0 && <EmptyState icon="users" title={t('noCustomers')} hint={t('noCustomersHint')} action={t('addCustomer')} onAction={() => setAdding(true)} />}
        {list.map((c) => (
          <button className="item prow" key={c.id} onClick={() => setOpen(c.id)}>
            <Avatar name={c.name} size={48} round />
            <div className="grow">
              <div className="t">{c.name}</div>
              <div className="s">{c.phone || '-'}{c.points > 0 && ` · ${c.points} ${t('points')}`}</div>
            </div>
            {c.balanceCents > 0 && <span className="stockpill low">{t('owes')} {formatUsd(c.balanceCents)}</span>}
            <Icon name="chevronRight" size={20} className="chev" />
          </button>
        ))}
      </div>
      {api.customers.length > 0 && <button className="fab" aria-label={t('addCustomer')} onClick={() => setAdding(true)}><Icon name="plus" size={28} strokeWidth={2.3} /></button>}
      {adding && (
        <Modal onClose={() => setAdding(false)}>
          <h2>{t('addCustomer')}</h2>
          <label htmlFor="nn">{t('customerName')}</label>
          <input id="nn" className="field" value={name} maxLength={60} autoFocus onChange={(e) => setName(e.target.value)} />
          <label htmlFor="np">{t('phoneNumber')}</label>
          <input id="np" className="field" inputMode="tel" value={phone} maxLength={20} onChange={(e) => setPhone(e.target.value)} />
          <label htmlFor="na">{t('address')}</label>
          <input id="na" className="field" value={address} maxLength={120} onChange={(e) => setAddress(e.target.value)} />
          <label htmlFor="nm">{t('note')}</label>
          <input id="nm" className="field" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
          {err && <p className="err">{err}</p>}
          <div className="row">
            <button className="btn ghost" onClick={() => setAdding(false)}>{t('cancel')}</button>
            <button className="btn primary" onClick={create}>{t('save')}</button>
          </div>
        </Modal>
      )}
      {openCustomer && <CustomerSheet customer={openCustomer} user={user} api={api} onClose={() => setOpen(null)} />}
    </>
  )
}
