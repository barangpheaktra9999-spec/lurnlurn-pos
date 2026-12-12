import Icon from './Icon'
import { useT } from '../i18n'

// Slim reminder when the service fee is due soon / overdue. It only reminds: it never blocks selling.
export default function BillingBanner({ status, onOpen }) {
  const { t } = useT()
  const text = status.state === 'soon' ? `${t('billingSoon')} · ${status.days} ${t('daysLeftWord')}`
    : status.state === 'grace' ? t('billingGrace') : t('billingOverdue')
  return (
    <button className={'update-banner billing ' + status.state} onClick={onOpen}>
      <Icon name="wallet" size={18} />
      <span>{text}</span>
      <Icon name="chevronRight" size={18} />
    </button>
  )
}
