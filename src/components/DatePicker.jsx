import { useState } from 'react'
import { useT } from '../i18n'
import { digits } from '../utils/money'
import { useBackLayer } from '../hooks/useBackLayer'
import Icon from './Icon'

const pad = (n) => String(n).padStart(2, '0')
const iso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`

// Branded calendar. value / onChange use 'YYYY-MM-DD' (or '' for none).
export default function DatePicker({ id, value, onChange }) {
  const { t } = useT()
  const months = t('monthNames').split(',')
  const days = t('dayLetters').split(',')
  const today = new Date()
  const start = value ? new Date(value + 'T00:00:00') : today
  const [open, setOpen] = useState(false)
  const [y, setY] = useState(start.getFullYear())
  const [m, setM] = useState(start.getMonth())
  const todayIso = iso(today.getFullYear(), today.getMonth(), today.getDate())
  const lead = new Date(y, m, 1).getDay()
  const count = new Date(y, m + 1, 0).getDate()
  const cells = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)]
  const shift = (n) => { const d = new Date(y, m + n, 1); setY(d.getFullYear()); setM(d.getMonth()) }
  useBackLayer(open, () => setOpen(false))
  const pick = (v) => { onChange(v); setOpen(false) }
  const show = (v) => { const d = new Date(v + 'T00:00:00'); return digits(`${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`) }

  return (
    <>
      <button id={id} type="button" className="field datebtn" onClick={() => setOpen(true)}>
        <Icon name="calendar" size={20} />
        <span className={value ? '' : 'ph'}>{value ? show(value) : t('pickDate')}</span>
      </button>
      {open && (
        <div className="dlg-back" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="dlg cal" role="dialog" aria-modal="true">
            <div className="cal-head">
              <button type="button" className="cal-nav" aria-label={t('prevMonth')} onClick={() => shift(-1)}>‹</button>
              <strong>{digits(`${months[m]} ${y}`)}</strong>
              <button type="button" className="cal-nav" aria-label={t('nextMonth')} onClick={() => shift(1)}>›</button>
            </div>
            <div className="cal-grid cal-dow">{days.map((d, i) => <span key={i}>{d}</span>)}</div>
            <div className="cal-grid">
              {cells.map((d, i) => d === null ? <span key={i} /> : (
                <button type="button" key={i} className={'cal-day' + (iso(y, m, d) === value ? ' sel' : '') + (iso(y, m, d) === todayIso ? ' today' : '')} onClick={() => pick(iso(y, m, d))}>{digits(d)}</button>
              ))}
            </div>
            <div className="row">
              <button type="button" className="btn ghost" onClick={() => pick('')}>{t('clear')}</button>
              <button type="button" className="btn ghost" onClick={() => { const n = new Date(); setY(n.getFullYear()); setM(n.getMonth()); pick(todayIso) }}>{t('today')}</button>
              <button type="button" className="btn primary" onClick={() => setOpen(false)}>{t('cancel')}</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
