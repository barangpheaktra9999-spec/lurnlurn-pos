import { useState } from 'react'
import Modal from './Modal'
import Icon from './Icon'
import { Avatar } from './Avatar'
import { useT } from '../i18n'
import { formatUsd } from '../utils/money'

// Choose the customer for this bill (for credit and loyalty points), or add a new one on the spot.
export default function CustomerPicker({ customers, currentId, onPick, onAdd, onClose }) {
  const { t } = useT()
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')

  const shown = customers.filter((c) => !q.trim() || c.name.toLowerCase().includes(q.trim().toLowerCase()) || c.phone.includes(q.trim()))

  async function create() {
    try {
      onPick(await onAdd({ name, phone, note }))
    } catch {
      setErr(t('nameNeeded'))
    }
  }

  return (
    <Modal onClose={onClose}>
      <h2>{t('chooseCustomer')}</h2>
      {adding ? (
        <>
          <label htmlFor="cname">{t('customerName')}</label>
          <input id="cname" className="field" value={name} maxLength={60} autoFocus onChange={(e) => setName(e.target.value)} />
          <label htmlFor="cphone">{t('phoneNumber')}</label>
          <input id="cphone" className="field" inputMode="tel" value={phone} maxLength={20} onChange={(e) => setPhone(e.target.value)} />
          <label htmlFor="cnote">{t('note')}</label>
          <input id="cnote" className="field" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
          {err && <p className="err">{err}</p>}
          <div className="row">
            <button className="btn ghost" onClick={() => setAdding(false)}>{t('cancel')}</button>
            <button className="btn primary" onClick={create}>{t('save')}</button>
          </div>
        </>
      ) : (
        <>
          <label className="search">
            <Icon name="search" size={19} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} aria-label={t('search')} />
          </label>
          <div className="custlist">
            <button className={'item rowbtn' + (currentId == null ? ' sel' : '')} onClick={() => onPick(null)}>
              <span className="txn-ico cash"><Icon name="users" size={20} /></span>
              <div className="grow"><div className="t">{t('walkIn')}</div></div>
              {currentId == null && <Icon name="check" size={18} />}
            </button>
            {shown.map((c) => (
              <button key={c.id} className={'item rowbtn' + (currentId === c.id ? ' sel' : '')} onClick={() => onPick(c.id)}>
                <Avatar name={c.name} size={40} round />
                <div className="grow">
                  <div className="t">{c.name}</div>
                  <div className="s">{c.phone}{c.points > 0 && ` · ${c.points} ${t('points')}`}</div>
                </div>
                {c.balanceCents > 0 && <span className="stockpill low">{t('owes')} {formatUsd(c.balanceCents)}</span>}
                {currentId === c.id && <Icon name="check" size={18} />}
              </button>
            ))}
          </div>
          <button className="btn ghost wide" onClick={() => setAdding(true)}><Icon name="plus" size={18} /> {t('addCustomer')}</button>
          <button className="btn primary wide" onClick={onClose}>{t('close')}</button>
        </>
      )}
    </Modal>
  )
}
