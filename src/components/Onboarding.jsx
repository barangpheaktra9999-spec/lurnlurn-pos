import { useT } from '../i18n'
import Icon from './Icon'

// A small checklist for a new shop: shop details, products, printer, first sale. It hides itself when done.
export default function Onboarding({ settings, productCount, hasSales, goProducts, goSettings, addSamples, onHide }) {
  const { t } = useT()
  if (settings.onboardingDone) return null
  const steps = [
    { id: 'shop', label: t('stepShop'), done: !!settings.shopPhone, go: goSettings },
    { id: 'products', label: t('stepProducts'), done: productCount > 0, go: goProducts },
    { id: 'printer', label: t('stepPrinter'), done: !!settings.printerAddress, go: goSettings },
    { id: 'sale', label: t('stepSale'), done: !!hasSales },
  ]
  const left = steps.filter((s) => !s.done).length
  return (
    <div className="onboard" data-testid="onboarding">
      <div className="onboard-head">
        <b>{left === 0 ? t('allDone') : t('onboard')}</b>
        <button type="button" className="linkbtn" onClick={onHide}>{t('hide')}</button>
      </div>
      {left > 0 && <p className="muted">{t('onboardHint')}</p>}
      {steps.map((s) => (
        <button key={s.id} type="button" className={'onboard-step' + (s.done ? ' done' : '')} disabled={s.done || !s.go} onClick={s.go}>
          <span className="tick">{s.done && <Icon name="check" size={14} strokeWidth={3} />}</span>
          {s.label}
        </button>
      ))}
      {productCount === 0 && <button type="button" className="btn ghost wide" onClick={addSamples}>{t('loadSamples')}</button>}
    </div>
  )
}
