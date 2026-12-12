import { askPrompt } from '../utils/dialog'
import { useMemo, useState } from 'react'
import { useT } from '../i18n'
import { formatUsd, formatRiel } from '../utils/money'
import Icon from '../components/Icon'
import { Avatar } from '../components/Avatar'
import EmptyState from '../components/EmptyState'
import CartDock from '../components/CartDock'
import PayModal from '../components/PayModal'
import DiscountModal from '../components/DiscountModal'
import BarcodeScanner from '../components/BarcodeScanner'
import { playBeep } from '../utils/sound'
import CustomerPicker from '../components/CustomerPicker'
import HoldsModal from '../components/HoldsModal'
import OptionsModal from '../components/OptionsModal'
import QuickSellModal from '../components/QuickSellModal'
import Onboarding from '../components/Onboarding'
import { expiryState } from '../utils/expiry'
import { OpenShiftCard, CloseShiftModal, ShiftSummaryModal } from '../components/ShiftModals'

const discountLabel = (d) => (d.type === 'percent' ? `-${d.value}%` : `-${formatUsd(d.value)}`)

export default function SellScreen({ products, cart, settings, user, shift, shiftApi, saveSale, goProducts, goSettings, customersApi, holdsApi, hot, hasSales, addSamples, hideOnboarding }) {
  const { t } = useT()
  const rate = settings.rate
  const [paying, setPaying] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [closing, setClosing] = useState(false)
  const [summary, setSummary] = useState(null) // shown after closing, even though the shift is gone
  const [discountFor, setDiscountFor] = useState(null) // productId | 'bill' | null
  const [query, setQuery] = useState('')
  const [onlyLow, setOnlyLow] = useState(false)
  const [cat, setCat] = useState('') // '' = all categories
  const [note, setNote] = useState('')
  const [pickingCustomer, setPickingCustomer] = useState(false)
  const [showHolds, setShowHolds] = useState(false)
  const [quick, setQuick] = useState(false)
  const [optionsFor, setOptionsFor] = useState(null) // product with options waiting for a choice

  const isLow = (p) => p.stock != null && p.stock <= settings.lowStockAt
  const lowCount = products.filter(isLow).length
  const categories = useMemo(() => [...new Set(products.map((p) => p.category).filter(Boolean))].sort(), [products])
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = products.filter((p) => (!onlyLow || isLow(p)) && (!cat || p.category === cat) && (!q || p.name.toLowerCase().includes(q) || (p.barcode || '').includes(q)))
    // best sellers of the last 30 days come first (stable: equal sellers keep their order)
    return list.map((p, i) => [p, i]).sort((a, b) => (hot?.[b[0].name] || 0) - (hot?.[a[0].name] || 0) || a[1] - b[1]).map((x) => x[0])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, query, onlyLow, cat, settings.lowStockAt, hot])

  if (shift === undefined) return null // still loading from the database
  if (shift === null) {
    return (
      <>
        <OpenShiftCard onOpen={(openingCents) => shiftApi.openShift({ openingCents, user })} />
        {summary && <ShiftSummaryModal summary={summary} onClose={() => setSummary(null)} />}
      </>
    )
  }

  const { priced } = cart

  // Build the sale from the cart. Every line is already a copy of name and price.
  const save = async (pay) => {
    const c = cart.customer
    const sale = await saveSale({
      items: priced.lines.map((l) => ({
        productId: l.productId, name: l.name, priceCents: l.priceCents, qty: l.qty,
        discount: l.discount, discountCents: l.discountCents,
        ...(l.costCents != null && { costCents: l.costCents }), ...(l.category && { category: l.category }),
      })),
      grossCents: priced.grossCents,
      lineDiscountCents: priced.lineDiscountCents,
      billDiscount: cart.billDiscount,
      billDiscountCents: priced.billDiscountCents,
      discountCents: priced.discountCents,
      redeemCents: priced.redeemCents,
      vatCents: priced.vatCents, vatMode: priced.vatMode, vatPercent: settings.vatPercent,
      totalCents: priced.totalCents,
      ...pay,
      ...(c && { customerId: c.id, customerName: c.name, pointsEarned: cart.earned, pointsRedeemed: cart.redeem.points }),
      shiftId: shift.id, cashierId: user.id, cashierName: user.name,
    })
    cart.clear()
    return sale
  }

  function flash(msg) {
    setNote(msg)
    setTimeout(() => setNote(''), 1800)
  }
  function add(p, picked) {
    if (p.options?.length && !picked) return setOptionsFor(p) // ask size / sugar first
    cart.add(p, picked)
    navigator.vibrate?.(8) // tiny tap feedback on phones that support it
  }
  // put the current cart aside (it can be recalled later)
  async function hold() {
    if (!cart.lines.length) return
    const label = await askPrompt(t('holdLabel'), '')
    if (label === null) return
    await holdsApi.saveHold({ ...cart.snapshot(), label })
    cart.clear()
    flash(t('held'))
  }
  // a cashier may not give a bigger discount than the owner allows
  function limitedDiscount(d) {
    if (user.role === 'owner' || !d || d.type !== 'percent' || d.value <= settings.cashierMaxDiscount) return d
    flash(`${t('discountTooHigh')} ${settings.cashierMaxDiscount}%`)
    return { ...d, value: settings.cashierMaxDiscount }
  }
  function onScan(code) {
    const p = products.find((x) => x.barcode === code)
    if (settings.sound) playBeep()
    if (p) { add(p); flash('✓ ' + p.name) } else flash(t('notFound') + ': ' + code)
  }

  const discountLine = cart.lines.find((l) => l.key === discountFor)
  const since = new Date(shift.openedAt).toTimeString().slice(0, 5)

  return (
    <>
      <div className="toolbar">
        <label className="search" data-tour="search">
          <Icon name="search" size={19} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('search')} aria-label={t('search')} />
          {query && <button type="button" aria-label={t('close')} onClick={() => setQuery('')}><Icon name="x" size={16} /></button>}
        </label>
        <button data-tour="scan" className="icon-btn scan" aria-label={t('scan')} onClick={() => setScanning(true)}><Icon name="scan" size={22} /></button>
        <button data-tour="quick" className="icon-btn scan" aria-label={t('quickSell')} onClick={() => setQuick(true)}><Icon name="plus" size={22} /></button>
        <button data-tour="holds" className="icon-btn scan holds" aria-label={t('heldBills')} onClick={() => setShowHolds(true)}>
          <Icon name="pause" size={22} />
          {holdsApi.holds.length > 0 && <b className="mini-badge">{holdsApi.holds.length}</b>}
        </button>
      </div>


      <div className="metabar">
        <button className="pill live" onClick={() => setClosing(true)} aria-label={t('closeShift')}>
          <i /> {t('shiftSince')} {since} <Icon name="chevronRight" size={14} />
        </button>
        {lowCount > 0 && (
          <button className={'pill warn' + (onlyLow ? ' on' : '')} onClick={() => setOnlyLow(!onlyLow)}>
            <Icon name="alert" size={14} /> {lowCount} {t('lowStock')}
          </button>
        )}
      </div>

      {categories.length > 0 && (
        <div className="catbar">
          {['', ...categories].map((c) => (
            <button key={c || 'all'} className={'catchip' + (cat === c ? ' on' : '')} onClick={() => setCat(c)}>{c || t('allCategories')}</button>
          ))}
        </div>
      )}

      <div className="screen-body">
        <Onboarding settings={settings} productCount={products.length} hasSales={hasSales} goProducts={goProducts} goSettings={goSettings} addSamples={addSamples} onHide={hideOnboarding} />
        {products.length === 0 ? (
          <EmptyState icon="box" title={t('noProducts')} hint={t('noProductsHint')} action={t('addFirst')} onAction={goProducts} />
        ) : shown.length === 0 ? (
          <EmptyState icon="search" title={t('noResults')} />
        ) : (
          <div className="grid">
            {shown.map((p, i) => {
              const qty = cart.qtyOf(p.id)
              const out = p.stock != null && p.stock < 1
              return (
                <button key={p.id} className={'prod' + (qty ? ' in' : '')} style={{ '--i': Math.min(i, 12) }} disabled={out} onClick={() => add(p)}>
                  <div className="prod-top">
                    <Avatar name={p.name} src={p.image} size={56} />
                    {qty > 0 && <span key={qty} className="badge">{qty}</span>}
                  </div>
                  <b className="prod-name">{p.name}</b>
                  <div className="prod-bottom">
                    <span className="price">{formatUsd(p.priceCents)}</span>
                    <small>{formatRiel(p.priceCents, rate)}</small>
                  </div>
                  {expiryState(p.expiresAt).state === 'expired' && <span className="stockpill out">{t('expiredTag')}</span>}
                  {expiryState(p.expiresAt).state === 'soon' && <span className="stockpill low">{t('expiresOn')} {p.expiresAt}</span>}
                  {p.stock != null && (
                    <span className={'stockpill' + (out ? ' out' : isLow(p) ? ' low' : '')}>
                      {out ? t('outOfStock') : `${t('stock')} ${p.stock}`}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>

      <CartDock
        cart={cart} rate={rate} settings={settings} onPay={() => setPaying(true)}
        onLineDiscount={setDiscountFor} onBillDiscount={() => setDiscountFor('bill')}
        onCustomer={() => setPickingCustomer(true)} onHold={hold}
      />

      {note && <div className="toast">{note}</div>}
      {paying && <PayModal totalCents={cart.totalCents} settings={settings} customer={cart.customer} onSave={save} onClose={() => setPaying(false)} />}
      {pickingCustomer && (
        <CustomerPicker
          customers={customersApi.customers} currentId={cart.customer?.id ?? null}
          onAdd={customersApi.addCustomer} onPick={(id) => { cart.setCustomerId(id); setPickingCustomer(false) }}
          onClose={() => setPickingCustomer(false)}
        />
      )}
      {showHolds && (
        <HoldsModal
          holds={holdsApi.holds} cartEmpty={cart.lines.length === 0} onRemove={holdsApi.removeHold} onClose={() => setShowHolds(false)}
          onRecall={(h) => { cart.load(h); holdsApi.removeHold(h.id); setShowHolds(false) }}
        />
      )}
      {quick && <QuickSellModal onClose={() => setQuick(false)} onAdd={(q) => { cart.addQuick({ ...q, name: q.name || t('quickItem') }); setQuick(false) }} />}
      {optionsFor && <OptionsModal product={optionsFor} onClose={() => setOptionsFor(null)} onAdd={(picked) => { cart.add(optionsFor, picked); setOptionsFor(null) }} />}
      {scanning && <BarcodeScanner onDetect={onScan} onClose={() => setScanning(false)} />}
      {closing && (
        <CloseShiftModal
          onClose={() => setClosing(false)}
          onSubmit={async (c) => {
            setSummary(await shiftApi.closeShift(shift.id, c))
            setClosing(false)
          }}
        />
      )}
      {discountFor && (
        <DiscountModal
          title={discountFor === 'bill' ? t('billDiscount') : discountLine?.name}
          current={discountFor === 'bill' ? cart.billDiscount : discountLine?.discount}
          onApply={(d) => {
            const ok = limitedDiscount(d)
            if (discountFor === 'bill') cart.setBillDiscount(ok)
            else cart.setDiscount(discountFor, ok)
            setDiscountFor(null)
          }}
          onClose={() => setDiscountFor(null)}
        />
      )}
    </>
  )
}
