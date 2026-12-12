import { useEffect, useMemo, useRef, useState } from 'react'
import Modal from './Modal'
import { useT } from '../i18n'
import { digits, formatUsd } from '../utils/money'
import { drawSticker, internalCode, STICKER_SIZES } from '../utils/barcode'
import { loadReceiptFonts } from '../utils/receipt'
import { usePrinterRaw } from '../hooks/usePrinter'
import { dotsForPaper } from '../utils/printer'

// Sticker maker: pick products + how many stickers of each, then print them on a Bluetooth sticker printer.
// Products without a barcode get an in-store code automatically when you print.
export default function StickerModal({ products, settings, onAssignCodes, onClose }) {
  const { t } = useT()
  const [query, setQuery] = useState('')
  const [copies, setCopies] = useState({}) // productId -> number of stickers
  const [size, setSize] = useState('40x30')
  const [busy, setBusy] = useState(false)
  const preview = useRef(null)
  const printer = usePrinterRaw(settings)

  const dims = useMemo(() => {
    const s = STICKER_SIZES[size]
    return { w: Math.min(s.w, dotsForPaper(settings.paperMm) === 576 ? 576 : 384), h: s.h }
  }, [size, settings.paperMm])
  const q = query.trim().toLowerCase()
  const shown = products.filter((p) => !q || p.name.toLowerCase().includes(q) || (p.barcode || '').includes(q) || (p.category || '').toLowerCase().includes(q))
  const picked = products.filter((p) => copies[p.id] > 0)
  const total = picked.reduce((n, p) => n + copies[p.id], 0)
  const codeOf = (p) => p.barcode || internalCode(p.id)
  const spec = (p) => ({ name: p.name, priceText: formatUsd(p.priceCents), code: codeOf(p) })
  const set = (id, n) => setCopies((c) => ({ ...c, [id]: Math.max(0, Math.min(99, n)) }))
  const first = picked[0]

  useEffect(() => {
    if (!first || !preview.current) return
    const draw = () => { try { drawSticker(preview.current, spec(first), dims) } catch { /* unsupported characters in the code */ } }
    draw()
    loadReceiptFonts().then(draw)
  }, [first, dims]) // eslint-disable-line react-hooks/exhaustive-deps

  async function print() {
    setBusy(true)
    try {
      await loadReceiptFonts()
      const missing = picked.filter((p) => !p.barcode).map((p) => ({ id: p.id, code: internalCode(p.id) }))
      if (missing.length) await onAssignCodes(missing)
      const canvases = []
      picked.forEach((p) => {
        for (let i = 0; i < copies[p.id]; i++) {
          const c = document.createElement('canvas')
          try { drawSticker(c, spec(p), dims); canvases.push(c) } catch { /* skip codes that cannot be drawn */ }
        }
      })
      if (canvases.length) await printer.printMany(canvases)
    } finally { setBusy(false) }
  }

  return (
    <Modal onClose={onClose}>
      <h2>{t('stickersTitle')}</h2>
      <p className="muted">{t('stickersHint')}</p>
      <label>{t('stickerSize')}</label>
      <div className="seg">
        {Object.keys(STICKER_SIZES).map((k) => <button key={k} className={size === k ? 'on' : ''} onClick={() => setSize(k)}>{digits(k.replace('x', '×'))} mm</button>)}
      </div>
      <input className="field" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('search')} aria-label={t('search')} />
      <div className="sticker-list">
        {shown.map((p) => (
          <div className={'item sticker-row' + (copies[p.id] > 0 ? ' sel' : '')} key={p.id}>
            <div className="grow"><div className="t">{p.name}</div><div className="s">{formatUsd(p.priceCents)}{p.barcode ? ' · ' + p.barcode : ''}</div></div>
            <div className="stepper">
              <button type="button" aria-label="-" onClick={() => set(p.id, (copies[p.id] || 0) - 1)}>−</button>
              <span>{digits(copies[p.id] || 0)}</span>
              <button type="button" aria-label="+" onClick={() => set(p.id, (copies[p.id] || 0) + 1)}>+</button>
            </div>
          </div>
        ))}
      </div>
      {first && (
        <>
          <p className="muted">{t('stickerPreview')}</p>
          <div className="sticker-prev"><canvas ref={preview} /></div>
        </>
      )}
      <div className="row">
        <button className="btn ghost" onClick={() => setCopies(Object.fromEntries(products.map((p) => [p.id, 1])))}>{t('stickerAll')}</button>
        <button className="btn ghost" onClick={() => setCopies({})}>{t('clear')}</button>
      </div>
      {printer.status !== 'idle' && printer.status !== 'printing' && (
        <p className={printer.status === 'ok' ? 'okmsg' : 'err'}>
          {printer.status === 'ok' ? t('printed') : printer.status === 'setup' ? t('printSetup') : printer.status === 'unsupported' ? t('printOnlyApp') : t(printer.errKey)}
        </p>
      )}
      <button className="btn primary wide" disabled={!total || busy || printer.status === 'printing'} onClick={print}>{t('stickerPrint')} ({digits(total)})</button>
      <button className="btn ghost wide" onClick={onClose}>{t('close')}</button>
    </Modal>
  )
}
