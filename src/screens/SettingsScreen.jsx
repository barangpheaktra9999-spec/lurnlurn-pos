import { askConfirm } from '../utils/dialog'
import { useState } from 'react'
import { useT } from '../i18n'
import Icon from '../components/Icon'
import Toggle from '../components/Toggle'
import { Avatar } from '../components/Avatar'
import UpdateModal from '../components/UpdateModal'
import AccountPanel from '../components/AccountPanel'
import { useAudit } from '../hooks/useAudit'
import { playSuccess } from '../utils/sound'
import { canPrintBluetooth, listPrinters, printSale, printErrorKey } from '../utils/printer'
import { APP_VERSION } from '../utils/update'
import { salesToCsv } from '../utils/csv'
import { validateBackup } from '../utils/backup'
import { downloadText } from '../utils/download'

// A text box that saves when you leave it. "parse" turns text into the stored value (or null = reject).
function Field({ label, value, onSave, parse = (v) => v.trim(), inputMode, hint }) {
  const [text, setText] = useState(String(value))
  const [bad, setBad] = useState(false)
  function commit() {
    const v = parse(text)
    if (v === null) return setBad(true)
    setBad(false)
    setText(String(v))
    if (v !== value) onSave(v)
  }
  return (
    <div className="frow">
      <label>{label}</label>
      <input className={'field' + (bad ? ' bad' : '')} inputMode={inputMode} value={text} onChange={(e) => setText(e.target.value)} onBlur={commit} />
      {hint && <small className="muted">{hint}</small>}
    </div>
  )
}

function Row({ icon, label, children }) {
  return (
    <div className="srow">
      <span className="sico"><Icon name={icon} size={20} /></span>
      <span className="slabel">{label}</span>
      {children}
    </div>
  )
}

function AddUser({ onAdd }) {
  const { t } = useT()
  const [name, setName] = useState('')
  const [role, setRole] = useState('cashier')
  const [pin, setPin] = useState('')
  const [err, setErr] = useState(false)
  async function add() {
    if (!name.trim() || !/^\d{4,6}$/.test(pin)) return setErr(true)
    await onAdd({ name: name.trim(), role, pin })
    setName(''); setPin(''); setErr(false)
  }
  return (
    <div className="group pad-in">
      <h3 className="group-title in">{t('addUser')}</h3>
      <input className="field" aria-label={t('yourName')} placeholder={t('yourName')} value={name} onChange={(e) => setName(e.target.value)} />
      <div className="seg">
        {['cashier', 'owner'].map((r) => (
          <button key={r} className={role === r ? 'on' : ''} onClick={() => setRole(r)}>{t(r)}</button>
        ))}
      </div>
      <input
        className="field" type="password" inputMode="numeric" maxLength={6}
        aria-label={t('pin')} placeholder={t('pinRule')} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
      />
      {err && <p className="err">{t('invalidInput')}</p>}
      <button className="btn primary wide" onClick={add}><Icon name="plus" size={18} /> {t('addUser')}</button>
    </div>
  )
}

// Choose the Bluetooth printer, paper size, and do a test print.
function PrinterPanel({ settings, setSetting }) {
  const { t } = useT()
  const [devices, setDevices] = useState(null) // null = list not opened
  const [msg, setMsg] = useState('')
  const [bad, setBad] = useState(false)
  const [busy, setBusy] = useState(false)
  const native = canPrintBluetooth()
  const say = (m, isBad = false) => { setMsg(m); setBad(isBad) }

  async function choose() {
    say('')
    try {
      setDevices(await listPrinters())
    } catch (e) {
      say(t(printErrorKey(e)), true)
    }
  }
  async function test() {
    if (!settings.printerAddress) return say(t('printSetup'), true)
    setBusy(true); say(t('printing'))
    // a small fake sale, so the owner can check width, Khmer text and the cutter
    const sale = {
      id: 0, createdAt: Date.now(), cashierName: '', method: 'cash', totalCents: 250, grossCents: 250, discountCents: 0, cashCents: 500, changeCents: 250,
      items: [{ name: 'ទឹកក្រូច Orange juice', priceCents: 125, qty: 2 }],
    }
    try {
      await printSale({ sale, rate: settings.rate, shop: { name: settings.shopName, address: settings.shopAddress, phone: settings.shopPhone, footer: settings.receiptFooter }, address: settings.printerAddress, paper: settings.paperMm })
      say(t('printed'))
    } catch (e) {
      console.error(e)
      say(t(printErrorKey(e)), true)
    }
    setBusy(false)
  }

  return (
    <div className="group pad-in">
      <div className="srow nopad">
        <span className="sico"><Icon name="receipt" size={20} /></span>
        <span className="slabel">{t('printer')}</span>
        <b className="ellipsis">{settings.printerName || t('printerNone')}</b>
      </div>
      {!native && <p className="muted">{t('printOnlyApp')}</p>}
      {native && <p className="muted">{t('printHelp')}</p>}
      <div className="frow">
        <label>{t('paperSize')}</label>
        <div className="seg">
          {[58, 80].map((mm) => (
            <button key={mm} className={settings.paperMm === mm ? 'on' : ''} onClick={() => setSetting('paperMm', mm)}>{mm} mm</button>
          ))}
        </div>
      </div>
      {native && (
        <>
          <button className="btn ghost" onClick={choose}><Icon name="search" size={18} /> {t('choosePrinter')}</button>
          {devices && (
            <div className="devlist">
              {devices.length === 0 && <p className="muted">{t('noPaired')}</p>}
              {devices.map((d) => (
                <button key={d.address} className={'dev' + (settings.printerAddress === d.address ? ' on' : '')}
                  onClick={() => { setSetting('printerAddress', d.address); setSetting('printerName', d.name); setDevices(null) }}>
                  <Icon name="receipt" size={18} /> <span className="grow">{d.name}<small className="muted"> {d.address}</small></span>
                  {settings.printerAddress === d.address && <Icon name="check" size={18} />}
                </button>
              ))}
            </div>
          )}
          <button className="btn ghost" disabled={busy} onClick={test}><Icon name="receipt" size={18} /> {t('testPrint')}</button>
          <div className="srow nopad">
            <span className="sico"><Icon name="bolt" size={20} /></span>
            <span className="slabel">{t('autoPrint')}</span>
            <Toggle on={settings.autoPrint} label={t('autoPrint')} onChange={(on) => setSetting('autoPrint', on)} />
          </div>
        </>
      )}
      {msg && <p className={bad ? 'err' : 'okmsg'}>{msg}</p>}
    </div>
  )
}

// Export JSON / CSV and restore from a backup file (owner only).
// Activity log: who voided, refunded, restocked, imported… (newest first)
function AuditPanel() {
  const { t } = useT()
  const rows = useAudit()
  return (
    <div className="group pad-in">
      {rows.length === 0 && <p className="muted">{t('noAudit')}</p>}
      {rows.slice(0, 40).map((r) => (
        <div className="txrow" key={r.id}>
          <span>{r.action} <em className="muted">{r.detail}</em></span>
          <small className="muted">{r.by} · {new Date(r.createdAt).toLocaleString('en-GB', { hour12: false }).slice(0, 17)}</small>
        </div>
      ))}
    </div>
  )
}

function BackupPanel({ data }) {
  const { t } = useT()
  const [msg, setMsg] = useState('')
  const [bad, setBad] = useState(false)
  const stamp = new Date().toISOString().slice(0, 10)
  const say = (m, isBad = false) => { setMsg(m); setBad(isBad); setTimeout(() => setMsg(''), 4000) }

  async function exportJson() {
    downloadText(`pos-backup-${stamp}.json`, JSON.stringify(await data.exportAll(), null, 2))
    say(t('exported'))
  }
  async function exportCsv() {
    downloadText(`pos-sales-${stamp}.csv`, salesToCsv(await data.allSales()), 'text/csv')
    say(t('exported'))
  }
  async function restore(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      if (file.size > 60 * 1024 * 1024) throw new Error('too big')
      const json = JSON.parse(await file.text())
      validateBackup(json) // reject a bad file BEFORE asking the owner to confirm
      if (!(await askConfirm(t('restoreConfirm'), { danger: true }))) return
      const r = await data.restoreAll(json)
      say(`${t('restored')}: ${r.products} ${t('tabProducts')}, ${r.sales} ${t('salesIn')}`)
    } catch (err) {
      console.error(err)
      say(t('restoreBad'), true)
    }
  }
  return (
    <div className="group pad-in">
      <button className="btn ghost" onClick={exportJson}><Icon name="download" size={18} /> {t('exportJson')}</button>
      <button className="btn ghost" onClick={exportCsv}><Icon name="download" size={18} /> {t('exportCsv')}</button>
      <label className="btn ghost photo-pick">
        <Icon name="share" size={18} /> {t('restore')}
        <input type="file" accept="application/json,.json" hidden onChange={restore} data-testid="restore-file" />
      </label>
      {msg && <p className={bad ? 'err' : 'okmsg'}>{msg}</p>}
    </div>
  )
}

// Current version + "Check for updates" (+ the update link, owner only).
function UpdatePanel({ update, settings, setSetting, isOwner }) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const msg = {
    checking: t('checking'), uptodate: t('upToDate'), nourl: t('updateNoUrl'),
    error: update.reason === 'offline' ? t('updateOffline') : update.reason === 'format' ? t('updateBadFile') : t('updateOffline'),
  }[update.status]
  return (
    <div className="group pad-in">
      <div className="srow nopad">
        <span className="sico"><Icon name="info" size={20} /></span>
        <span className="slabel">{t('currentVersion')}</span>
        <b>v{APP_VERSION}</b>
      </div>
      {update.available && (
        <button className="btn primary" onClick={() => setOpen(true)}><Icon name="download" size={18} /> {t('updateAvailable')} · v{update.available.version}</button>
      )}
      <button className="btn ghost" disabled={update.status === 'checking'} onClick={update.check}><Icon name="globe" size={18} /> {t('checkNow')}</button>
      {msg && <p className={update.status === 'error' ? 'err' : 'muted'}>{msg}</p>}
      {isOwner && (
        <Field
          label={t('updateUrl')} value={settings.updateUrl} onSave={(v) => setSetting('updateUrl', v)}
          parse={(v) => { const x = v.trim(); if (!x) return ''; try { return new URL(x).protocol === 'https:' ? x : null } catch { return null } }}
        />
      )}
      {open && update.available && (
        <UpdateModal latest={update.available} onLater={() => { update.dismiss(); setOpen(false) }} onClose={() => setOpen(false)} />
      )}
    </div>
  )
}

export default function SettingsScreen({ settings, setSetting, onTour, auth, data, update, accountApi }) {
  const { t } = useT()
  const [msg, setMsg] = useState('')
  const posInt = (v) => (/^\d{1,7}$/.test(v.trim()) && parseInt(v, 10) > 0 ? parseInt(v, 10) : null)
  const nonNeg = (v) => (/^\d{1,6}$/.test(v.trim()) ? parseInt(v, 10) : null)

  async function removeUser(u) {
    const owners = auth.users.filter((x) => x.role === 'owner').length
    if (u.id === auth.user.id) return setMsg(t('cannotDeleteSelf'))
    if (u.role === 'owner' && owners < 2) return
    await auth.removeUser(u.id)
  }

  return (
    <div className="screen-body pad">
      <div className="profile">
        <Avatar name={auth.user.name} size={58} round />
        <div className="grow">
          <div className="pname">{auth.user.name}</div>
          <span className={'rolepill ' + auth.user.role}>{t(auth.user.role)}</span>
        </div>
        <button className="btn ghost sm" onClick={auth.logout}><Icon name="logout" size={18} /> {t('logout')}</button>
      </div>

      {auth.isOwner && (
        <>
          <h3 className="group-title">{t('account')}</h3>
          <AccountPanel accountApi={accountApi} />
        </>
      )}

      <h3 className="group-title">{t('appearance')}</h3>
      <div className="group">
        <Row icon={settings.theme === 'dark' ? 'moon' : 'sun'} label={t('darkMode')}>
          <Toggle on={settings.theme === 'dark'} label={t('darkMode')} onChange={(on) => setSetting('theme', on ? 'dark' : 'light')} />
        </Row>
        <Row icon="bolt" label={t('soundOn')}>
          <Toggle on={settings.sound} label={t('soundOn')} onChange={(on) => { setSetting('sound', on); if (on) playSuccess() }} />
        </Row>
        <Row icon="type" label={t('khmerDigits')}>
          <Toggle on={settings.khmerDigits} label={t('khmerDigits')} onChange={(on) => setSetting('khmerDigits', on)} />
        </Row>
        <Row icon="type" label={t('bigText')}>
          <Toggle on={settings.bigText} label={t('bigText')} onChange={(on) => setSetting('bigText', on)} />
        </Row>
        <Row icon="globe" label={t('language')}>
          <div className="seg mini">
            <button className={settings.lang === 'km' ? 'on' : ''} onClick={() => setSetting('lang', 'km')}>ខ្មែរ</button>
            <button className={settings.lang === 'en' ? 'on' : ''} onClick={() => setSetting('lang', 'en')}>EN</button>
          </div>
        </Row>
      </div>

      {auth.isOwner && (
        <>
          <h3 className="group-title">{t('shopSection')}</h3>
          <div className="group pad-in">
            <Field label={t('shopName')} value={settings.shopName} onSave={(v) => setSetting('shopName', v)} parse={(v) => v.trim() || null} />
            <Field label={t('rate')} value={settings.rate} onSave={(v) => setSetting('rate', v)} parse={posInt} inputMode="numeric" />
            <Field label={t('lowStockAt')} value={settings.lowStockAt} onSave={(v) => setSetting('lowStockAt', v)} parse={nonNeg} inputMode="numeric" />
          </div>

          <h3 className="group-title">{t('receiptSection')}</h3>
          <div className="group pad-in">
            <Field label={t('shopAddress')} value={settings.shopAddress} onSave={(v) => setSetting('shopAddress', v)} />
            <Field label={t('shopPhone')} value={settings.shopPhone} onSave={(v) => setSetting('shopPhone', v)} inputMode="tel" />
            <Field label={t('receiptFooter')} value={settings.receiptFooter} onSave={(v) => setSetting('receiptFooter', v)} />
          </div>

          <h3 className="group-title">{t('tax')}</h3>
          <div className="group pad-in">
            <div className="frow">
              <label>{t('vat')}</label>
              <div className="seg mini">
                {[['off', t('vatOff')], ['add', t('vatAdd')], ['included', t('vatInc')]].map(([k, l]) => (
                  <button key={k} className={settings.vatMode === k ? 'on' : ''} onClick={() => setSetting('vatMode', k)}>{l}</button>
                ))}
              </div>
            </div>
            {settings.vatMode !== 'off' && (
              <>
                <Field label={t('vatPercent')} value={settings.vatPercent} onSave={(v) => setSetting('vatPercent', v)} parse={(v) => (/^\d{1,2}$/.test(v.trim()) ? parseInt(v, 10) : null)} inputMode="numeric" />
                <Field label={t('vatNumber')} value={settings.vatNumber} onSave={(v) => setSetting('vatNumber', v)} />
              </>
            )}
          </div>

          <h3 className="group-title">{t('loyalty')}</h3>
          <div className="group">
            <Row icon="crown" label={t('loyaltyOn')}>
              <Toggle on={settings.loyaltyOn} label={t('loyaltyOn')} onChange={(on) => setSetting('loyaltyOn', on)} />
            </Row>
          </div>
          {settings.loyaltyOn && (
            <div className="group pad-in">
              <Field label={t('pointsPerDollar')} value={settings.pointsPerDollar} onSave={(v) => setSetting('pointsPerDollar', v)} parse={nonNeg} inputMode="numeric" />
              <Field label={t('pointsValue')} value={(settings.pointsValueCents / 100).toFixed(2)} onSave={(v) => setSetting('pointsValueCents', Math.round(v * 100))}
                parse={(v) => { const n = Number(v.trim()); return Number.isFinite(n) && n > 0 && n <= 100 ? n.toFixed(2) : null }} inputMode="decimal" />
            </div>
          )}

          <h3 className="group-title">{t('security')}</h3>
          <div className="group pad-in">
            <div className="frow">
              <label>{t('autoLock')}</label>
              <div className="seg mini">
                {[0, 1, 5, 15].map((m) => (
                  <button key={m} className={settings.autoLockMin === m ? 'on' : ''} onClick={() => setSetting('autoLockMin', m)}>{m === 0 ? t('autoLockOff') : `${m} ${t('minutes')}`}</button>
                ))}
              </div>
            </div>
            <Field label={t('cashierMax')} value={settings.cashierMaxDiscount} onSave={(v) => setSetting('cashierMaxDiscount', v)} parse={(v) => (/^\d{1,3}$/.test(v.trim()) && parseInt(v, 10) <= 100 ? parseInt(v, 10) : null)} inputMode="numeric" />
          </div>
          <h3 className="group-title">{t('auditLog')}</h3>
          <AuditPanel />

          <h3 className="group-title">{t('printer')}</h3>
          <PrinterPanel settings={settings} setSetting={setSetting} />

          <h3 className="group-title">{t('khqrSection')}</h3>
          <div className="group pad-in">
            <Field label={t('bakongId')} value={settings.bakongId} onSave={(v) => setSetting('bakongId', v)} parse={(v) => v.trim()} />
            <Field label={t('merchantName')} value={settings.merchantName} onSave={(v) => setSetting('merchantName', v)} />
            <Field label={t('merchantCity')} value={settings.merchantCity} onSave={(v) => setSetting('merchantCity', v)} parse={(v) => v.trim() || null} />
          </div>

          <h3 className="group-title">{t('members')}</h3>
          <div className="group">
            {auth.users.map((u) => (
              <div className="srow" key={u.id}>
                <Avatar name={u.name} size={38} round />
                <span className="slabel"><b>{u.name}</b><small className="muted"> · {t(u.role)}</small></span>
                <button className="icon-btn sm danger" aria-label={t('delete') + ' ' + u.name} onClick={() => removeUser(u)}><Icon name="trash" size={17} /></button>
              </div>
            ))}
          </div>
          {msg && <p className="err">{msg}</p>}
          <AddUser onAdd={auth.addUser} />
        </>
      )}

      {auth.isOwner && (
        <>
          <h3 className="group-title">{t('backup')}</h3>
          <BackupPanel data={data} />
        </>
      )}

      <h3 className="group-title">{t('tourHelp')}</h3>
      <div className="group pad-in"><button className="btn ghost wide" onClick={onTour}><Icon name="info" size={18} /> {t('tourOpen')}</button></div>

      <h3 className="group-title">{t('updates')}</h3>
      <UpdatePanel update={update} settings={settings} setSetting={setSetting} isOwner={auth.isOwner} />

      <div className="about">
        <img src="/logo.png" width="34" height="34" alt="" />
        <div><b>LurnLurn POS</b><br /><small className="muted">{t('version')} {APP_VERSION} · {t('offline')}</small></div>
      </div>
    </div>
  )
}
