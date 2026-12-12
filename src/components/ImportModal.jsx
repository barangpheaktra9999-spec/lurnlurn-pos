import { useState } from 'react'
import Modal from './Modal'
import { useT } from '../i18n'
import { parseCsv, rowsToProducts } from '../utils/importCsv'

// Choose a CSV file, see what will be imported, then import. Nothing is saved until the owner taps Import.
export default function ImportModal({ products, onImport, onClose }) {
  const { t } = useT()
  const [result, setResult] = useState(null)
  const [bad, setBad] = useState(false)
  const [done, setDone] = useState(null)

  async function pick(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > 5 * 1024 * 1024) return setBad(true)
    const r = rowsToProducts(parseCsv(await file.text()), products)
    if (r.errors[0]?.reason === 'header' || r.errors[0]?.reason === 'empty') return setBad(true)
    setBad(false)
    setResult(r)
  }

  return (
    <Modal onClose={onClose}>
      <h2>{t('importCsv')}</h2>
      {done != null ? (
        <>
          <p className="okmsg center">{t('importDone')}: {done}</p>
          <button className="btn primary wide" onClick={onClose}>{t('close')}</button>
        </>
      ) : (
        <>
          <p className="muted">{t('importHint')}</p>
          <label className="btn ghost wide">
            {t('importPick')}
            <input type="file" accept=".csv,text/csv,text/plain" hidden onChange={pick} data-testid="csv-pick" />
          </label>
          {bad && <p className="err">{t('importBad')}</p>}
          {result && (
            <div className="card">
              <p><b>{result.products.length}</b> {t('importReady')}</p>
              {result.skipped > 0 && <p className="muted">{result.skipped} {t('importSkipped')}</p>}
              {result.errors.length > 0 && (
                <p className="err">{result.errors.length} {t('importErrors')}: {result.errors.slice(0, 5).map((x) => `${t('importLine')} ${x.line}`).join(', ')}</p>
              )}
              <button className="btn primary wide" disabled={!result.products.length} onClick={async () => setDone(await onImport(result.products))}>{t('importGo')}</button>
            </div>
          )}
          <button className="btn ghost wide" onClick={onClose}>{t('cancel')}</button>
        </>
      )}
    </Modal>
  )
}
