import { useState } from 'react'
import Modal from './Modal'
import EmptyState from './EmptyState'
import Icon from './Icon'
import { useT } from '../i18n'
import { formatUsd, parseCents } from '../utils/money'

// Shop expenses (rent, electricity, salary…). They are subtracted from the profit.
export default function ExpenseModal({ expenses, onAdd, onRemove, onClose }) {
  const { t } = useT()
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [bad, setBad] = useState(false)

  async function add() {
    const cents = parseCents(amount)
    if (!cents || cents <= 0) return setBad(true)
    await onAdd({ name, cents })
    setName(''); setAmount(''); setBad(false)
  }

  return (
    <Modal onClose={onClose}>
      <h2>{t('expenses')}</h2>
      <input className="field" value={name} maxLength={60} placeholder={t('expenseName')} aria-label={t('expenseName')} onChange={(e) => setName(e.target.value)} />
      <div className="row">
        <input className="field" inputMode="decimal" value={amount} placeholder="USD" aria-label={t('price')} onChange={(e) => setAmount(e.target.value)} />
        <button className="btn primary" style={{ flex: 0.6 }} onClick={add}><Icon name="plus" size={18} /> {t('addExpense')}</button>
      </div>
      {bad && <p className="err">{t('invalidInput')}</p>}
      <div className="inbox">
        {expenses.length === 0 && <EmptyState icon="wallet" title={t('noExpenses')} />}
        {expenses.map((e) => (
          <div className="txrow" key={e.id}>
            <span>{e.name} <em className="muted">{new Date(e.createdAt).toLocaleDateString('en-GB')}</em></span>
            <b>{formatUsd(e.cents)} <button className="linkbtn" onClick={() => onRemove(e.id)} aria-label={t('remove')}><Icon name="x" size={14} /></button></b>
          </div>
        ))}
      </div>
      <button className="btn ghost wide" onClick={onClose}>{t('close')}</button>
    </Modal>
  )
}
