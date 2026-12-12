import { useState } from 'react'
import Modal from './Modal'
import Icon from './Icon'
import { useT } from '../i18n'

export const TOUR_VERSION = '2.2'

// Step-by-step guide for first-time users and for people who just got a new version.
export default function Tour({ isOwner, onClose }) {
  const { t } = useT()
  const [i, setI] = useState(0)
  const steps = [
    { id: 'Welcome', icon: 'store' },
    { id: 'Sell', icon: 'cart' },
    { id: 'Pay', icon: 'wallet' },
    isOwner && { id: 'Products', icon: 'box' },
    { id: 'Customers', icon: 'users', isNew: true },
    { id: 'Hold', icon: 'pause', isNew: true },
    { id: 'Sales', icon: 'chart' },
    { id: 'Settings', icon: 'sliders' },
  ].filter(Boolean)
  const s = steps[i]
  const last = i === steps.length - 1
  return (
    <Modal>
      <div className="tour" data-testid="tour">
        <span className="tour-ico"><Icon name={s.icon} size={34} /></span>
        <h2>{t(`tour${s.id}T`)} {s.isNew && <em className="tag gold">{t('tourNew')}</em>}</h2>
        <p>{t(`tour${s.id}B`)}</p>
        <div className="dots" aria-hidden="true">{steps.map((x, k) => <i key={x.id} className={k === i ? 'on' : ''} />)}</div>
        <div className="row">
          {i === 0
            ? <button className="btn ghost" onClick={onClose}>{t('tourSkip')}</button>
            : <button className="btn ghost" onClick={() => setI(i - 1)}>{t('tourBack')}</button>}
          <button className="btn primary" onClick={() => (last ? onClose() : setI(i + 1))}>{last ? t('tourDone') : t('tourNext')}</button>
        </div>
      </div>
    </Modal>
  )
}
