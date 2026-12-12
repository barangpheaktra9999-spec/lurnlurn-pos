import Modal from './Modal'
import Icon from './Icon'
import { useT } from '../i18n'
import { APP_VERSION } from '../utils/update'

// Shows what is new and a Download button. The download opens in the phone's browser,
// then the user taps the downloaded file to install (Android checks it is the same app).
export default function UpdateModal({ latest, onLater, onClose }) {
  const { t, lang } = useT()
  const notes = latest.notes[lang] || latest.notes.en || latest.notes.km
  return (
    <Modal onClose={latest.mandatory ? undefined : onClose}>
      <div className="update-head">
        <span className="update-ico"><Icon name="download" size={26} /></span>
        <div>
          <h2>{latest.mandatory ? t('mustUpdate') : t('updateAvailable')}</h2>
          <div className="muted">v{APP_VERSION} → <b>v{latest.version}</b>{latest.released ? ` · ${latest.released}` : ''}</div>
        </div>
      </div>
      {notes && (
        <div className="update-notes">
          <div className="muted">{t('whatsNew')}</div>
          <p>{notes}</p>
        </div>
      )}
      <p className="muted">{t('updateHow')}</p>
      <a className="btn primary wide" href={latest.apkUrl} target="_blank" rel="noopener noreferrer">
        <Icon name="download" size={20} /> {t('updateNow')}
      </a>
      {!latest.mandatory && <button className="btn ghost wide" onClick={onLater}>{t('later')}</button>}
      <p className="muted center" style={{ marginTop: 8 }}>{new URL(latest.apkUrl).host}</p>
    </Modal>
  )
}
