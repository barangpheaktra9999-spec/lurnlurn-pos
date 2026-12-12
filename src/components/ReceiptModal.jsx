import { askConfirm } from '../utils/dialog'
import { useEffect, useRef, useState } from 'react'
import RefundModal from './RefundModal'
import { downloadImage, shareImage, savePdf } from '../utils/fileShare'
import { dotsForPaper } from '../utils/printer'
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

  // colour = for the screen, Share and Download. print = pure black & white, exactly what the mini printer prints.
  const [mode, setMode] = useState('colour')
  const [msg, setMsg] = useState('')
  useEffect(() => {
    const draw = () => {
      if (!canvas.current) return
      if (mode === 'colour') drawReceipt(canvas.current, { sale, rate, shop }, { width: 600, scale: 2, variant: 'premium' })
      else drawReceipt(canvas.current, { sale, rate, shop }, { width: dotsForPaper(settings.paperMm), scale: 2, variant: 'thermal' })
    }
    draw()
    loadReceiptFonts().then(draw)
  }, [sale, rate, shop, mode, settings.paperMm])

  const filename = 'receipt-' + sale.id
  const run = async (fn) => {
    setMsg('')
    try {
      const r = await fn()
      setMsg(r === 'saved' ? t('savedToDownloads') : '')
    } catch (e) {
      console.error(e)
      setMsg(t('fileError'))
    }
  }

  return (
    <Modal onClose={onClose}>
      <h2>{t('receipt')}</h2>
      <div className="seg">
        <button className={mode === 'colour' ? 'on' : ''} onClick={() => setMode('colour')}>{t('modeColour')}</button>
        <button className={mode === 'print' ? 'on' : ''} onClick={() => setMode('print')}><Icon name="printer" size={18} /> {t('modePrint')}</button>
      </div>
      <div className="receipt-wrap"><canvas ref={canvas} className="receipt-canvas" /></div>
      {mode === 'colour' ? (
        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn ghost" onClick={() => run(() => shareImage(canvas.current, filename + '.png', t('share')))}>{t('share')}</button>
          <button className="btn ghost" onClick={() => run(() => downloadImage(canvas.current, filename + '.png'))}>{t('download')}</button>
          <button className="btn ghost" onClick={() => run(() => savePdf(canvas.current, filename + '.pdf', t('share')))}>{t('printOther')}</button>
        </div>
      ) : (
        <>
          <button className="btn primary wide" disabled={printer.status === 'printing'} onClick={() => printer.print(sale, shop)}>
            <Icon name="receipt" size={20} /> {printer.status === 'printing' ? t('printing') : t('printBt')}
          </button>
          {printer.status !== 'idle' && printer.status !== 'printing' && (
            <p className={printer.status === 'ok' ? 'okmsg' : 'err'}>
              {printer.status === 'ok' ? t('printed') : printer.status === 'setup' ? t('printSetup') : printer.status === 'unsupported' ? t('printOnlyApp') : t(printer.errKey)}
            </p>
          )}
        </>
      )}
      {msg && <p className={msg === t('fileError') ? 'err' : 'okmsg'} role="status">{msg}</p>}
      {onRefund && !sale.voided && (
        <button className="btn ghost wide" onClick={() => setRefunding(true)}>{t('refund')}</button>
      )}
      {refunding && <RefundModal sale={sale} onRefund={onRefund} onClose={() => setRefunding(false)} />}
      {onVoid && !sale.voided && (
        <button className="btn danger wide" onClick={async () => (await askConfirm(t('voidConfirm'), { danger: true, okKey: 'voidSale' })) && onVoid(sale)}>{t('voidSale')}</button>
      )}
      <button className="btn ghost wide" onClick={onClose}>{t('close')}</button>
    </Modal>
  )
}
