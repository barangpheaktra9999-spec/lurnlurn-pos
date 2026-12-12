import { useEffect, useRef, useState } from 'react'
import Modal from './Modal'
import { useT } from '../i18n'
import { drawLabel, internalCode } from '../utils/barcode'
import { formatUsd } from '../utils/money'
import { loadReceiptFonts } from '../utils/receipt'
import { usePrinterRaw } from '../hooks/usePrinter'
import { dotsForPaper } from '../utils/printer'

// A product label with a Code 128 barcode: print it on the Bluetooth printer or share the image.
// If the product has no barcode yet, the owner can make an in-store one.
export default function LabelModal({ product, settings, onMakeCode, onClose }) {
  const { t } = useT()
  const canvas = useRef(null)
  const [code, setCode] = useState(product.barcode || '')
  const printer = usePrinterRaw(settings)

  useEffect(() => {
    if (!code || !canvas.current) return
    const draw = () => { try { drawLabel(canvas.current, { name: product.name, priceText: formatUsd(product.priceCents), code }, dotsForPaper(settings.paperMm)) } catch { /* unsupported characters */ } }
    draw()
    loadReceiptFonts().then(draw)
  }, [code, product, settings.paperMm])

  async function make() {
    const c = internalCode(product.id)
    await onMakeCode(c)
    setCode(c)
  }
  async function share() {
    const blob = await new Promise((r) => canvas.current.toBlob(r, 'image/png'))
    const file = new File([blob], `label-${product.id}.png`, { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }) } catch { /* cancelled */ } }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); URL.revokeObjectURL(a.href) }
  }

  return (
    <Modal onClose={onClose}>
      <h2>{t('labelsTitle')}</h2>
      {code ? (
        <>
          <div className="receipt-wrap"><canvas ref={canvas} className="receipt-canvas" /></div>
          <div className="row">
            <button className="btn ghost" onClick={share}>{t('labelShare')}</button>
            <button className="btn primary" disabled={printer.status === 'printing'} onClick={() => printer.printCanvas(canvas.current)}>{t('labelPrint')}</button>
          </div>
          {printer.status !== 'idle' && printer.status !== 'printing' && (
            <p className={printer.status === 'ok' ? 'okmsg' : 'err'}>
              {printer.status === 'ok' ? t('printed') : printer.status === 'setup' ? t('printSetup') : printer.status === 'unsupported' ? t('printOnlyApp') : t(printer.errKey)}
            </p>
          )}
        </>
      ) : (
        <>
          <p className="muted">{t('labelNoCode')}</p>
          <button className="btn primary wide" onClick={make}>{t('makeCode')}</button>
        </>
      )}
      <button className="btn ghost wide" onClick={onClose}>{t('close')}</button>
    </Modal>
  )
}
