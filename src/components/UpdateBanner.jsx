import Icon from './Icon'
import { useT } from '../i18n'

// Slim gold bar under the header: "New version available".
export default function UpdateBanner({ latest, onOpen }) {
  const { t } = useT()
  return (
    <button className={'update-banner' + (latest.mandatory ? ' must' : '')} onClick={onOpen}>
      <Icon name="download" size={18} />
      <span>{latest.mandatory ? t('mustUpdate') : t('updateAvailable')} · v{latest.version}</span>
      <Icon name="chevronRight" size={18} />
    </button>
  )
}
