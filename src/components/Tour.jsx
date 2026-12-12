import { useBackLayer } from '../hooks/useBackLayer'
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import Icon from './Icon'
import { useT } from '../i18n'

export const TOUR_VERSION = '2.2'

const PAD = 8 // space around the highlighted element

// Animated coach tour: a spotlight glides from one real button to the next and a card explains it.
// Steps that point at something not on screen (e.g. no shift open yet) show as a centred card instead.
export default function Tour({ isOwner, goTab, onClose }) {
  useBackLayer(true, () => (onClose(), true))
  const { t } = useT()
  const [i, setI] = useState(0)
  const [rect, setRect] = useState(null) // spotlight box (null = centred card)
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight })

  const steps = useMemo(() => [
    { id: 'Welcome', icon: 'store' },
    { id: 'Search', icon: 'search', tab: 'sell', sel: '[data-tour="search"]' },
    { id: 'Scan', icon: 'scan', tab: 'sell', sel: '[data-tour="scan"]' },
    { id: 'Quick', icon: 'plus', tab: 'sell', sel: '[data-tour="quick"]', isNew: true },
    { id: 'Holds', icon: 'pause', tab: 'sell', sel: '[data-tour="holds"]', isNew: true },
    { id: 'Grid', icon: 'box', tab: 'sell', sel: '.grid .prod' },
    { id: 'Cart', icon: 'cart', tab: 'sell', sel: '.dock-bar' },
    isOwner && { id: 'Products', icon: 'box', tab: 'products', sel: '[data-tab="products"]' },
    { id: 'Customers', icon: 'users', tab: 'customers', sel: '[data-tab="customers"]', isNew: true },
    { id: 'Sales', icon: 'chart', tab: 'sales', sel: '[data-tab="sales"]' },
    { id: 'Settings', icon: 'sliders', tab: 'settings', sel: '[data-tab="settings"]' },
    { id: 'Bell', icon: 'bell', tab: 'sell', sel: '[data-tour="bell"]' },
    { id: 'End', icon: 'check', tab: 'sell' },
  ].filter(Boolean), [isOwner])
  const s = steps[i]
  const last = i === steps.length - 1

  // measure the target of the current step (after switching tab, wait for it to render)
  const measure = useCallback(() => {
    const el = s.sel && document.querySelector(s.sel)
    if (!el) return setRect(null)
    const r = el.getBoundingClientRect()
    setRect({ x: r.left - PAD, y: r.top - PAD, w: r.width + PAD * 2, h: r.height + PAD * 2, r: Math.min(20, (r.height + PAD * 2) / 2) })
  }, [s])

  useEffect(() => {
    if (s.tab) goTab(s.tab)
    const timers = [120, 450].map((ms) => setTimeout(measure, ms)) // second pass catches slow renders
    return () => timers.forEach(clearTimeout)
  }, [s, goTab, measure])

  useLayoutEffect(() => {
    const onResize = () => { setVp({ w: window.innerWidth, h: window.innerHeight }); measure() }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [measure])

  // card position: under the target if there is room, otherwise above it; centred when no target
  const cardW = Math.min(340, vp.w - 24)
  let card = { left: (vp.w - cardW) / 2, top: Math.max(vp.h / 2 - 140, 24) }
  let arrow = null
  if (rect) {
    const below = rect.y + rect.h + 16 + 210 < vp.h
    card = {
      left: Math.min(Math.max(12, rect.x + rect.w / 2 - cardW / 2), vp.w - cardW - 12),
      top: below ? rect.y + rect.h + 14 : Math.max(12, rect.y - 14 - 200),
    }
    arrow = { left: Math.min(Math.max(rect.x + rect.w / 2 - card.left - 8, 18), cardW - 34), below }
  }

  return (
    <div className="coach" data-testid="tour" role="dialog" aria-modal="true" aria-label={t('tourHelp')}>
      {rect ? (
        <div className="coach-spot" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h, borderRadius: rect.r }}><i /></div>
      ) : <div className="coach-dim" />}
      <div key={i} className={'coach-card' + (rect ? '' : ' center')} style={{ left: card.left, top: card.top, width: cardW }}>
        {arrow && <span className={'coach-arrow ' + (arrow.below ? 'up' : 'down')} style={{ left: arrow.left }} />}
        <div className="coach-head">
          <span className="coach-ico"><Icon name={s.icon} size={s.sel ? 22 : 30} /></span>
          <h3>{t(`tour${s.id}T`)} {s.isNew && <em className="tag gold">{t('tourNew')}</em>}</h3>
          <span className="coach-count">{i + 1}/{steps.length}</span>
        </div>
        <p>{t(`tour${s.id}B`)}</p>
        <div className="dots" aria-hidden="true">{steps.map((x, k) => <i key={x.id} className={k === i ? 'on' : k < i ? 'past' : ''} />)}</div>
        <div className="row">
          {i === 0
            ? <button className="btn ghost sm" onClick={onClose}>{t('tourSkip')}</button>
            : <button className="btn ghost sm" onClick={() => setI(i - 1)}>{t('tourBack')}</button>}
          <button className="btn primary sm" onClick={() => (last ? onClose() : setI(i + 1))}>{last ? t('tourDone') : t('tourNext')}</button>
        </div>
      </div>
    </div>
  )
}
