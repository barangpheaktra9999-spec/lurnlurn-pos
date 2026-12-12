import { useEffect, useMemo, useRef, useState } from 'react'
import { LangContext, makeT } from './i18n'
import { useProducts } from './hooks/useProducts'
import { useSales } from './hooks/useSales'
import { useSettings } from './hooks/useSettings'
import { useCart } from './hooks/useCart'
import { useAuth } from './hooks/useAuth'
import { useShift } from './hooks/useShift'
import { useUpdate } from './hooks/useUpdate'
import { useOnline } from './hooks/useOnline'
import { useMessages } from './hooks/useMessages'
import { useAccount } from './hooks/useAccount'
import { useCustomers } from './hooks/useCustomers'
import { useHolds } from './hooks/useHolds'
import { setKhmerDigits } from './utils/money'
import { sampleProducts } from './utils/samples'
import Tour, { TOUR_VERSION } from './components/Tour'
import CustomersScreen from './screens/CustomersScreen'
import BillingBanner from './components/BillingBanner'
import NotificationsModal from './components/NotificationsModal'
import UpdateBanner from './components/UpdateBanner'
import UpdateModal from './components/UpdateModal'
import { useBackLayer } from './hooks/useBackLayer'
import DialogHost from './components/DialogHost'
import TabBar from './components/TabBar'
import Logo from './components/Logo'
import Icon from './components/Icon'
import { Avatar } from './components/Avatar'
import SellScreen from './screens/SellScreen'
import ProductsScreen from './screens/ProductsScreen'
import SalesScreen from './screens/SalesScreen'
import SettingsScreen from './screens/SettingsScreen'
import { SetupScreen, LoginScreen } from './screens/AuthScreens'

export default function App() {
  const [tab, setTab] = useState('sell')
  useBackLayer(tab !== 'sell', () => setTab('sell')) // phone back: return to Sell before leaving the app
  const { settings, setSetting } = useSettings()
  const auth = useAuth()
  const { products, ...productActions } = useProducts()
  const salesApi = useSales()
  const shiftApi = useShift()
  const customersApi = useCustomers()
  const holdsApi = useHolds()
  const cart = useCart(settings, customersApi.customers) // lives here so the cart survives tab switches
  const update = useUpdate(settings, setSetting)
  const [updateOpen, setUpdateOpen] = useState(false)
  const [inboxOpen, setInboxOpen] = useState(false)
  const [tourOpen, setTourOpen] = useState(false)
  const online = useOnline()
  const inbox = useMessages()
  const accountApi = useAccount(settings)

  const lang = settings.lang
  const t = makeT(lang)
  setKhmerDigits(settings.khmerDigits) // 123 -> ១២៣ for every money amount (see utils/money.js)

  // best sellers of the last 30 days: product name -> pieces sold
  const hot = useMemo(() => {
    const m = {}
    salesApi.recent.filter((x) => !x.voided).forEach((x) => x.items.forEach((i) => { m[i.name] = (m[i.name] || 0) + i.qty }))
    return m
  }, [salesApi.recent])

  // auto-lock: log out after some idle minutes
  const [lockedMsg, setLockedMsg] = useState(false)
  const idleTimer = useRef(null)
  useEffect(() => {
    if (!auth.user || !(settings.autoLockMin > 0)) return undefined
    const reset = () => {
      clearTimeout(idleTimer.current)
      idleTimer.current = setTimeout(() => { setLockedMsg(true); auth.logout() }, settings.autoLockMin * 60000)
    }
    const evs = ['pointerdown', 'keydown', 'touchstart']
    evs.forEach((e) => window.addEventListener(e, reset, { passive: true }))
    reset()
    return () => { clearTimeout(idleTimer.current); evs.forEach((e) => window.removeEventListener(e, reset)) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.user?.id, settings.autoLockMin])
  useEffect(() => { if (auth.user) setLockedMsg(false) }, [auth.user])

  // dark mode: a data attribute that the CSS reads
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme
  }, [settings.theme])

  // owner sees everything; cashier does not see the Products tab
  const tabs = auth.isOwner ? ['sell', 'products', 'customers', 'sales', 'settings'] : ['sell', 'customers', 'sales', 'settings']
  const current = tabs.includes(tab) ? tab : 'sell'

  function logout() {
    cart.clear()
    setTab('sell')
    auth.logout()
  }

  let body
  if (auth.users === undefined) body = null // loading
  else if (auth.users.length === 0) body = <SetupScreen onCreate={auth.createOwner} />
  else if (!auth.user) body = <LoginScreen users={auth.users} onLogin={auth.login} />
  else {
    body = (
      <>
        {auth.isOwner && ['soon', 'grace', 'overdue'].includes(accountApi.status.state) && current !== 'settings' && (
          <BillingBanner status={accountApi.status} onOpen={() => setTab('settings')} />
        )}
        {update.showBanner && current !== 'settings' && <UpdateBanner latest={update.available} onOpen={() => setUpdateOpen(true)} />}
        <main className="main" key={current}>
          {current === 'sell' && (
            <SellScreen
              products={products} cart={cart} settings={settings} user={auth.user}
              shift={shiftApi.shift} shiftApi={shiftApi} saveSale={salesApi.saveSale} goProducts={() => setTab('products')}
              goSettings={() => setTab('settings')} customersApi={customersApi} holdsApi={holdsApi} hot={hot}
              hasSales={salesApi.recent.length > 0} hideOnboarding={() => setSetting('onboardingDone', true)}
              addSamples={() => productActions.importProducts(sampleProducts(lang), auth.user)}
            />
          )}
          {current === 'products' && <ProductsScreen products={products} settings={settings} actions={productActions} user={auth.user} />}
          {current === 'customers' && <CustomersScreen api={customersApi} user={auth.user} />}
          {current === 'sales' && (
            <SalesScreen
              recent={salesApi.recent} settings={settings} isOwner={auth.isOwner} user={auth.user}
              exportAll={salesApi.exportAll} allSales={salesApi.allSales} voidSale={salesApi.voidSale} refundSale={salesApi.refundSale}
            />
          )}
          {current === 'settings' && <SettingsScreen
              settings={settings} setSetting={setSetting} onTour={() => setTourOpen(true)} auth={{ ...auth, logout }} update={update} accountApi={accountApi}
              data={{ exportAll: salesApi.exportAll, allSales: salesApi.allSales, restoreAll: salesApi.restoreAll }}
            />}
        </main>
        {(tourOpen || (settings.tourSeen !== TOUR_VERSION && !!shiftApi.shift)) && (
          <Tour isOwner={auth.isOwner} goTab={setTab} onClose={() => { setTourOpen(false); setSetting('tourSeen', TOUR_VERSION) }} />
        )}
        {updateOpen && update.available && (
          <UpdateModal latest={update.available} onLater={() => { update.dismiss(); setUpdateOpen(false) }} onClose={() => setUpdateOpen(false)} />
        )}
        {inboxOpen && (
          <NotificationsModal
            messages={inbox.messages} onRead={inbox.markRead} onReadAll={inbox.markAllRead}
            hasUpdate={!!update.available} canSeeAccount={auth.isOwner}
            onViewUpdate={() => { setInboxOpen(false); setUpdateOpen(true) }}
            onViewAccount={() => { setInboxOpen(false); setTab('settings') }}
            onClose={() => setInboxOpen(false)}
          />
        )}
        <TabBar tabs={tabs} tab={current} onChange={setTab} cartCount={cart.lines.reduce((n, l) => n + l.qty, 0)} />
      </>
    )
  }

  const titles = { sell: 'appSell', products: 'appProducts', customers: 'appCustomers', sales: 'appSales', settings: 'appSettings' }
  return (
    <LangContext.Provider value={{ lang, t }}>
      <DialogHost />
      <div className={'phone' + (settings.bigText ? ' big' : '')} lang={lang}>
        {!online && <div className="banner off" role="status">{t('statusOffline')}</div>}
        <header className={'top' + (auth.user ? '' : ' bare') + (online ? ' safe' : '')}>
          {auth.user ? (
            <div className="brand">
              <span className="logo-tile"><Logo size={30} /></span>
              <div className="brand-text">
                <div className="brand-name">{settings.shopName}</div>
                <h1>{t(titles[current])}</h1>
              </div>
            </div>
          ) : <span />}
          <div className="top-actions">
            <button className="lang" onClick={() => setSetting('lang', lang === 'km' ? 'en' : 'km')} aria-label={t('language')}>
              <span className={lang === 'km' ? 'on' : ''}>ខ្មែរ</span><span className={lang === 'en' ? 'on' : ''}>EN</span>
            </button>
            {auth.user && (
              <button data-tour="bell" className="bell" aria-label={t('notifications')} onClick={() => setInboxOpen(true)}>
                <Icon name="bell" size={22} />
                {inbox.unread > 0 && <span className="badge">{inbox.unread > 9 ? '9+' : inbox.unread}</span>}
              </button>
            )}
            {auth.user && (
              <button className="me" aria-label={t('tabSettings')} onClick={() => setTab('settings')}>
                <Avatar name={auth.user.name} size={40} round />
                <i className={'status-dot' + (online ? '' : ' off')} title={online ? t('statusOnline') : t('statusOffline')} />
              </button>
            )}
          </div>
        </header>
        {lockedMsg && !auth.user && <p className="okmsg center" role="status">{t('lockedIdle')}</p>}
        {body}
      </div>
    </LangContext.Provider>
  )
}
