import { useEffect, useRef } from 'react'
import Modal from './Modal'
import { useT } from '../i18n'
import { formatUsd } from '../utils/money'
import { drawTextSheet } from '../utils/textSheet'
import { dotsForPaper } from '../utils/printer'
import { loadReceiptFonts } from '../utils/receipt'
import { usePrinterRaw } from '../hooks/usePrinter'

// End-of-day report (Z-report): totals for the day, ready to print on the thermal printer.
export default function ZReportModal({ z, shopName, settings, onClose }) {
  const { t } = useT()
  const canvas = useRef(null)
  const printer = usePrinterRaw(settings)

  const rows = [
    { left: shopName, center: true, size: 18, weight: 700 },
    { left: t('zTitle'), center: true, size: 16, weight: 700 },
    { left: new Date().toLocaleString('en-GB'), center: true, size: 12, gap: 4 },
    { line: true },
    { left: t('bills'), right: z.bills },
    { left: t('itemsSold'), right: z.items },
    { left: t('total'), right: formatUsd(z.totalCents), size: 18, weight: 700 },
    { left: t('cashShort'), right: formatUsd(z.cashCents) },
    { left: 'KHQR', right: formatUsd(z.khqrCents) },
    { left: t('creditShort'), right: formatUsd(z.creditCents) },
    { line: true },
    { left: t('discounts'), right: '-' + formatUsd(z.discountCents) },
    { left: t('refunds'), right: '-' + formatUsd(z.refundCents) },
    { left: t('vatTotal'), right: formatUsd(z.vatCents) },
    { left: t('voidedBills'), right: z.voidedCount },
    { left: t('expensesTotal'), right: formatUsd(z.expenseCents) },
    { line: true },
    { left: t('topProducts'), weight: 700 },
    ...z.top.map((p) => ({ left: `${p.name} ×${p.qty}`, right: formatUsd(p.cents), size: 13 })),
    { line: true },
    { left: 'LurnLurn POS', center: true, size: 11 },
  ]

  useEffect(() => {
    const draw = () => canvas.current && drawTextSheet(canvas.current, rows, dotsForPaper(settings.paperMm))
    draw()
    loadReceiptFonts().then(draw)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [z, settings.paperMm])

  return (
    <Modal onClose={onClose}>
      <h2>{t('zReport')}</h2>
      <div className="receipt-wrap"><canvas ref={canvas} className="receipt-canvas" /></div>
      <button className="btn primary wide" disabled={printer.status === 'printing'} onClick={() => printer.printCanvas(canvas.current)}>{t('printZ')}</button>
      {printer.status !== 'idle' && printer.status !== 'printing' && (
        <p className={printer.status === 'ok' ? 'okmsg' : 'err'}>
          {printer.status === 'ok' ? t('printed') : printer.status === 'setup' ? t('printSetup') : printer.status === 'unsupported' ? t('printOnlyApp') : t(printer.errKey)}
        </p>
      )}
      <button className="btn ghost wide" onClick={onClose}>{t('close')}</button>
    </Modal>
  )
}
