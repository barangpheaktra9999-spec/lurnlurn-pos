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
import { OpenShiftCard, CloseShiftModal, ShiftSummaryModal } from '../components/ShiftModals'

const discountLabel = (d) => (d.type === 'percent' ? `-${d.value}%` : `-${formatUsd(d.value)}`)

export default function SellScreen({ products, cart, settings, user, shift, shiftApi, saveSale, goProducts }) {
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

  const isLow = (p) => p.stock != null && p.stock <= settings.lowStockAt
  const lowCount = products.filter(isLow).length
  const categories = useMemo(() => [...new Set(products.map((p) => p.category).filter(Boolean))].sort(), [products])
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products.filter((p) => (!onlyLow || isLow(p)) && (!cat || p.category === cat) && (!q || p.name.toLowerCase().includes(q) || (p.barcode || '').includes(q)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, query, onlyLow, cat, settings.lowStockAt])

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
  const save = async ({ method, cashCents }) => {
    const sale = await saveSale({
      items: priced.lines.map((l) => ({
        productId: l.productId, name: l.name, priceCents: l.priceCents, qty: l.qty,
        discount: l.discount, discountCents: l.discountCents,
      })),
      grossCents: priced.grossCents,
      lineDiscountCents: priced.lineDiscountCents,
      billDiscount: cart.billDiscount,
      billDiscountCents: priced.billDiscountCents,
      discountCents: priced.discountCents,
      totalCents: priced.totalCents,
      cashCents, method,
      shiftId: shift.id, cashierId: user.id, cashierName: user.name,
    })
    cart.clear()
    return sale
  }

  function flash(msg) {
    setNote(msg)
    setTimeout(() => setNote(''), 1800)
  }
  function add(p) {
    cart.add(p)
    navigator.vibrate?.(8) // tiny tap feedback on phones that support it
  }
  function onScan(code) {
    const p = products.find((x) => x.barcode === code)
    if (p) { add(p); flash('✓ ' + p.name) } else flash(t('notFound') + ': ' + code)
  }

  const discountLine = cart.lines.find((l) => l.productId === discountFor)
  const since = new Date(shift.openedAt).toTimeString().slice(0, 5)

  return (
    <>
      <div className="toolbar">
        <label className="search">
          <Icon name="search" size={19} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('search')} aria-label={t('search')} />
          {query && <button type="button" aria-label={t('close')} onClick={() => setQuery('')}><Icon name="x" size={16} /></button>}
        </label>
        <button className="icon-btn scan" aria-label={t('scan')} onClick={() => setScanning(true)}><Icon name="scan" size={22} /></button>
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
        cart={cart} rate={rate} onPay={() => setPaying(true)}
        onLineDiscount={setDiscountFor} onBillDiscount={() => setDiscountFor('bill')}
      />

      {note && <div className="toast">{note}</div>}
      {paying && <PayModal totalCents={cart.totalCents} settings={settings} onSave={save} onClose={() => setPaying(false)} />}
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
            if (discountFor === 'bill') cart.setBillDiscount(d)
            else cart.setDiscount(discountFor, d)
            setDiscountFor(null)
          }}
          onClose={() => setDiscountFor(null)}
        />
      )}
    </>
  )
}
