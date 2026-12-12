import { useEffect, useRef, useState } from 'react'
import RefundModal from './RefundModal'
import Modal from './Modal'
import { useT } from '../i18n'
import { drawReceipt, loadReceiptFonts } from '../utils/receipt'
import { usePrinter } from '../hooks/usePrinter'
import Icon from './Icon'

// onVoid (optional): shows a "Void sale" button - only the owner gets it.
export default function ReceiptModal({ sale, rate, shop, settings, onVoid, onRefund, onClose }) {
  const [refunding, setRefunding] = useState(false)
  const { t } = useT()
  const printer = usePrinter(settings)
  const canvas = useRef(null)

  useEffect(() => {
    // wait for fonts so Khmer text is drawn with the right font
    const draw = () => canvas.current && drawReceipt(canvas.current, { sale, rate, shop }, { width: 600, scale: 2, variant: 'premium' })
    draw()
    loadReceiptFonts().then(draw)
  }, [sale, rate, shop])

  const filename = 'receipt-' + sale.id + '.png'
  const toBlob = () => new Promise((res) => canvas.current.toBlob(res, 'image/png'))

  async function download() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(await toBlob())
    a.download = filename
    a.click()
    URL.revokeObjectURL(a.href)
  }

  async function share() {
    const file = new File([await toBlob()], filename, { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }) } catch { /* user cancelled */ }
    } else {
      download() // this device cannot share files
    }
  }

  return (
    <Modal onClose={onClose}>
      <h2>{t('receipt')}</h2>
      <div className="receipt-wrap"><canvas ref={canvas} className="receipt-canvas" /></div>
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn ghost" onClick={share}>{t('share')}</button>
        <button className="btn ghost" onClick={download}>{t('download')}</button>
        <button className="btn ghost" onClick={() => window.print()}>{t('printOther')}</button>
      </div>
      <button className="btn primary wide" disabled={printer.status === 'printing'} onClick={() => printer.print(sale, shop)}>
        <Icon name="receipt" size={20} /> {printer.status === 'printing' ? t('printing') : t('printBt')}
      </button>
      {printer.status !== 'idle' && printer.status !== 'printing' && (
        <p className={printer.status === 'ok' ? 'okmsg' : 'err'}>
          {printer.status === 'ok' ? t('printed') : printer.status === 'setup' ? t('printSetup') : printer.status === 'unsupported' ? t('printOnlyApp') : t(printer.errKey)}
        </p>
      )}
      {onRefund && !sale.voided && (
        <button className="btn ghost wide" onClick={() => setRefunding(true)}>{t('refund')}</button>
      )}
      {refunding && <RefundModal sale={sale} onRefund={onRefund} onClose={() => setRefunding(false)} />}
      {onVoid && !sale.voided && (
        <button className="btn danger wide" onClick={() => window.confirm(t('voidConfirm')) && onVoid(sale)}>{t('voidSale')}</button>
      )}
      <button className="btn ghost wide" onClick={onClose}>{t('close')}</button>
    </Modal>
  )
}
