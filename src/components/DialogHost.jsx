import { useEffect, useState } from 'react'
import { useT } from '../i18n'
import { onDialog } from '../utils/dialog'
import { useBackLayer } from '../hooks/useBackLayer'
import Icon from './Icon'

// Branded replacement for window.confirm / window.prompt.
export default function DialogHost() {
  const { t } = useT()
  const [d, setD] = useState(null)
  const [text, setText] = useState('')
  useEffect(() => onDialog((spec) => { setText(spec.value || ''); setD(spec) }), [])
  useBackLayer(!!d, () => { d?.resolve(d.kind === 'prompt' ? null : false); setD(null) })
  if (!d) return null
  const done = (v) => { d.resolve(v); setD(null) }
  const isPrompt = d.kind === 'prompt'
  return (
    <div className="dlg-back" onClick={(e) => e.target === e.currentTarget && done(isPrompt ? null : false)}>
      <div className="dlg" role="alertdialog" aria-modal="true">
        {!isPrompt && <div className={'dlg-ico' + (d.danger ? ' danger' : '')}><Icon name={d.danger ? 'trash' : 'bell'} size={26} /></div>}
        <p className="dlg-msg">{d.message}</p>
        {isPrompt && <input className="field" autoFocus maxLength={60} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && done(text.trim())} />}
        <div className="row">
          <button className="btn ghost" onClick={() => done(isPrompt ? null : false)}>{t('cancel')}</button>
          <button className={'btn ' + (d.danger ? 'danger' : 'primary')} onClick={() => done(isPrompt ? text.trim() : true)}>{d.okKey ? t(d.okKey) : t('ok')}</button>
        </div>
      </div>
    </div>
  )
}
