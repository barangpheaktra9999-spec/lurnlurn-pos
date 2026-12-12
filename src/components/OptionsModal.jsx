import { useState } from 'react'
import Modal from './Modal'
import { useT } from '../i18n'
import { formatUsd } from '../utils/money'
import { applyChoices } from '../utils/options'

// Pick size / sugar / extras for a product (e.g. a coffee) before it goes into the cart.
export default function OptionsModal({ product, onAdd, onClose }) {
  const { t } = useT()
  const [picked, setPicked] = useState({})

  let extra = 0
  let ready = true
  try {
    extra = applyChoices(product.options, picked).extraCents
  } catch {
    ready = false // a required group is still empty
  }

  return (
    <Modal onClose={onClose}>
      <h2>{product.name}</h2>
      {product.options.map((g) => (
        <div key={g.name} className="optgroup">
          <div className="optname">{g.name}{g.required && <em className="tag gold">{t('required')}</em>}</div>
          <div className="chips">
            {g.choices.map((c) => (
              <button
                key={c.label} type="button" className={'catchip' + (picked[g.name] === c.label ? ' on' : '')}
                onClick={() => setPicked((p) => ({ ...p, [g.name]: p[g.name] === c.label && !g.required ? undefined : c.label }))}
              >
                {c.label}{c.priceCents > 0 && <small> +{formatUsd(c.priceCents)}</small>}
              </button>
            ))}
          </div>
        </div>
      ))}
      <button className="btn primary wide" disabled={!ready} onClick={() => onAdd(picked)}>
        {t('addToCart')} · {formatUsd(product.priceCents + extra)}
      </button>
      <button className="btn ghost wide" onClick={onClose}>{t('cancel')}</button>
    </Modal>
  )
}
