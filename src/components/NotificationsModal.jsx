import Modal from './Modal'
import Icon from './Icon'
import EmptyState from './EmptyState'
import { useT } from '../i18n'

const ICON = { announcement: 'bell', update: 'download', billing: 'wallet', tip: 'bolt' }

function when(ms) {
  const d = new Date(ms)
  const diff = Date.now() - ms
  if (diff < 24 * 3600e3 && new Date().getDate() === d.getDate()) return d.toTimeString().slice(0, 5)
  return d.toLocaleDateString('en-GB')
}

// Inbox: announcements, update notices and billing reminders from the company.
export default function NotificationsModal({ messages, onRead, onReadAll, onViewUpdate, onViewAccount, hasUpdate, canSeeAccount, onClose }) {
  const { t, lang } = useT()
  const pick = (o) => o[lang] || o.en || o.km

  return (
    <Modal onClose={onClose}>
      <div className="inbox-head">
        <h2>{t('notifications')}</h2>
        {messages.some((m) => !m.read) && <button className="linkbtn" onClick={onReadAll}>{t('markAllRead')}</button>}
      </div>
      {messages.length === 0 && <EmptyState icon="bell" title={t('noNotifications')} />}
      <div className="inbox">
        {messages.map((m) => (
          <div key={m.id} className={'msg' + (m.read ? '' : ' unread')} onClick={() => !m.read && onRead(m.id)}>
            <span className={'msg-ico ' + m.type}><Icon name={ICON[m.type] || 'bell'} size={20} /></span>
            <div className="msg-main">
              <div className="msg-top"><b>{pick(m.title)}</b><span className="muted">{when(m.createdAt)}</span></div>
              {pick(m.body) && <p>{pick(m.body)}</p>}
              <div className="msg-actions">
                {m.type === 'update' && hasUpdate && <button className="chipbtn" onClick={() => { onRead(m.id); onViewUpdate() }}>{t('viewUpdate')}</button>}
                {m.type === 'billing' && canSeeAccount && <button className="chipbtn" onClick={() => { onRead(m.id); onViewAccount() }}>{t('viewAccount')}</button>}
                {m.url && <a className="chipbtn" href={m.url} target="_blank" rel="noopener noreferrer">{t('openLink')}</a>}
              </div>
            </div>
            {!m.read && <i className="udot" aria-hidden="true" />}
          </div>
        ))}
      </div>
      <button className="btn ghost wide" onClick={onClose}>{t('close')}</button>
    </Modal>
  )
}
