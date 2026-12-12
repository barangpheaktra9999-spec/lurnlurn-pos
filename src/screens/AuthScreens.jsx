import { useEffect, useState, useCallback } from 'react'
import { useT } from '../i18n'
import Logo from '../components/Logo'
import Icon from '../components/Icon'
import Numpad from '../components/Numpad'
import { Avatar } from '../components/Avatar'
import { applyKey } from '../utils/keypad'

const PIN_OK = /^\d{4,6}$/

function Hero({ small }) {
  return (
    <div className={'hero' + (small ? ' small' : '')}>
      <div className="hero-logo"><Logo size={small ? 48 : 74} /></div>
      <div className="hero-name">LurnLurn <span>POS</span></div>
    </div>
  )
}

// First run: create the owner account.
export function SetupScreen({ onCreate }) {
  const { t } = useT()
  const [name, setName] = useState('')
  const [pin, setPin] = useState('')
  const [pin2, setPin2] = useState('')
  const [err, setErr] = useState('')

  function submit(e) {
    e.preventDefault()
    if (!name.trim() || !PIN_OK.test(pin)) return setErr(t('pinRule'))
    if (pin !== pin2) return setErr(t('pinMismatch'))
    onCreate({ name: name.trim(), pin })
  }

  return (
    <form className="auth pad" onSubmit={submit}>
      <Hero />
      <h2>{t('setupOwner')}</h2>
      <label htmlFor="n">{t('yourName')}</label>
      <input id="n" className="field" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      <label htmlFor="p1">{t('pin')} · {t('pinRule')}</label>
      <input id="p1" className="field" type="password" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
      <label htmlFor="p2">{t('pinConfirm')}</label>
      <input id="p2" className="field" type="password" inputMode="numeric" maxLength={6} value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, ''))} />
      {err && <p className="err">{err}</p>}
      <button className="btn primary wide">{t('createAccount')}</button>
    </form>
  )
}

// Pick a user, then type the PIN on the big number pad. 5 wrong tries = 30 second wait.
export function LoginScreen({ users, onLogin }) {
  const { t } = useT()
  const [chosen, setChosen] = useState(users.length === 1 ? users[0] : null)
  const [pin, setPin] = useState('')
  const [tries, setTries] = useState(0)
  const [lockedUntil, setLockedUntil] = useState(0)
  const [now, setNow] = useState(Date.now())
  const [err, setErr] = useState('')
  const [shake, setShake] = useState(0)

  useEffect(() => {
    if (!lockedUntil) return
    const id = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(id)
  }, [lockedUntil])

  const locked = now < lockedUntil

  const submit = useCallback(() => {
    if (locked || !chosen || pin.length < 4) return
    if (onLogin(chosen, pin)) return
    const n = tries + 1
    setPin('')
    setShake((s) => s + 1)
    if (n >= 5) {
      setTries(0)
      setLockedUntil(Date.now() + 30000)
      setNow(Date.now())
      setErr(t('locked'))
    } else {
      setTries(n)
      setErr(t('wrongPin'))
    }
  }, [locked, chosen, pin, onLogin, tries, t])

  const press = useCallback((k) => { setErr(''); setPin((v) => applyKey(v, k, { maxLen: 6 })) }, [])

  if (!chosen) {
    return (
      <div className="auth pad">
        <Hero />
        <h2>{t('chooseUser')}</h2>
        {users.map((u) => (
          <button key={u.id} className="item userbtn" onClick={() => setChosen(u)}>
            <Avatar name={u.name} size={46} round />
            <div className="grow"><div className="t">{u.name}</div><span className={'rolepill ' + u.role}>{t(u.role)}</span></div>
            <Icon name="chevronRight" size={20} className="chev" />
          </button>
        ))}
      </div>
    )
  }
  return (
    <div className="auth pad login">
      <Hero small />
      <Avatar name={chosen.name} size={56} round className="center-av" />
      <h2>{chosen.name}</h2>
      <p className="muted center">{t('enterPin')}</p>
      <div key={shake} className={'dots' + (shake ? ' shake' : '')} aria-label={t('pin')}>
        {Array.from({ length: Math.max(4, pin.length) }).map((_, i) => <i key={i} className={i < pin.length ? 'on' : ''} />)}
      </div>
      <p className="err center" style={{ minHeight: '1.4em' }}>{locked ? t('locked') : err}</p>
      <Numpad onKey={press} onEnter={submit} />
      <button className="btn primary wide" disabled={locked || pin.length < 4} onClick={submit}><Icon name="lock" size={18} /> {t('login')}</button>
      {users.length > 1 && <button className="btn ghost wide" onClick={() => { setChosen(null); setPin(''); setErr('') }}>{t('back')}</button>}
    </div>
  )
}
