import { useT } from '../i18n'
import Icon from './Icon'

const ICONS = { sell: 'cart', products: 'box', sales: 'chart', customers: 'users', settings: 'sliders' }

export default function TabBar({ tabs, tab, onChange, cartCount }) {
  const { t } = useT()
  return (
    <nav className="tabs">
      {tabs.map((id) => (
        <button key={id} data-tab={id} className={'tab' + (tab === id ? ' on' : '')} onClick={() => onChange(id)}>
          <span className="tab-ico">
            <Icon name={ICONS[id]} size={23} />
            {id === 'sell' && cartCount > 0 && tab !== 'sell' && <b className="tab-badge">{cartCount}</b>}
          </span>
          <span>{t('tab' + id[0].toUpperCase() + id.slice(1))}</span>
        </button>
      ))}
    </nav>
  )
}
