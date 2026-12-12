import { useEffect, useState } from 'react'
import { LangContext, makeT } from './i18n'
import { useProducts } from './hooks/useProducts'
import { useSales } from './hooks/useSales'
import { useSettings } from './hooks/useSettings'
import { useCart } from './hooks/useCart'
import { useAuth } from './hooks/useAuth'
import { useShift } from './hooks/useShift'
import { useUpdate } from './hooks/useUpdate'
import UpdateBanner from './components/UpdateBanner'
import UpdateModal from './components/UpdateModal'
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
  const { settings, setSetting } = useSettings()
  const auth = useAuth()
  const { products, ...productActions } = useProducts()
  const salesApi = useSales()
  const shiftApi = useShift()
  const cart = useCart() // lives here so the cart survives tab switches
  const update = useUpdate(settings, setSetting)
  const [updateOpen, setUpdateOpen] = useState(false)

  const lang = settings.lang
  const t = makeT(lang)

  // dark mode: a data attribute that the CSS reads
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme
  }, [settings.theme])

  // owner sees everything; cashier does not see the Products tab
  const tabs = auth.isOwner ? ['sell', 'products', 'sales', 'settings'] : ['sell', 'sales', 'settings']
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
        {update.showBanner && current !== 'settings' && <UpdateBanner latest={update.available} onOpen={() => setUpdateOpen(true)} />}
        <main className="main" key={current}>
          {current === 'sell' && (
            <SellScreen
              products={products} cart={cart} settings={settings} user={auth.user}
              shift={shiftApi.shift} shiftApi={shiftApi} saveSale={salesApi.saveSale} goProducts={() => setTab('products')}
            />
          )}
          {current === 'products' && <ProductsScreen products={products} settings={settings} actions={productActions} />}
          {current === 'sales' && (
            <SalesScreen
              recent={salesApi.recent} settings={settings} isOwner={auth.isOwner} user={auth.user}
              exportAll={salesApi.exportAll} allSales={salesApi.allSales} voidSale={salesApi.voidSale}
            />
          )}
          {current === 'settings' && <SettingsScreen
              settings={settings} setSetting={setSetting} auth={{ ...auth, logout }} update={update}
              data={{ exportAll: salesApi.exportAll, allSales: salesApi.allSales, restoreAll: salesApi.restoreAll }}
            />}
        </main>
        {updateOpen && update.available && (
          <UpdateModal latest={update.available} onLater={() => { update.dismiss(); setUpdateOpen(false) }} onClose={() => setUpdateOpen(false)} />
        )}
        <TabBar tabs={tabs} tab={current} onChange={setTab} cartCount={cart.lines.reduce((n, l) => n + l.qty, 0)} />
      </>
    )
  }

  const titles = { sell: 'appSell', products: 'appProducts', sales: 'appSales', settings: 'appSettings' }
  return (
    <LangContext.Provider value={{ lang, t }}>
      <div className={'phone' + (settings.bigText ? ' big' : '')} lang={lang}>
        <div className="banner">{t('offline')}</div>
        <header className={'top' + (auth.user ? '' : ' bare')}>
          {auth.user ? (
            <div className="brand">
              <Logo size={38} />
              <div className="brand-text">
                <div className="brand-name">{settings.shopName}</div>
                <h1>{t(titles[current])}</h1>
              </div>
            </div>
          ) : <span />}
          <div className="top-actions">
            <button className="lang" onClick={() => setSetting('lang', lang === 'km' ? 'en' : 'km')} aria-label={t('language')}>
              <Icon name="globe" size={17} /> {t('langButton')}
            </button>
            {auth.user && (
              <button className="me" aria-label={t('tabSettings')} onClick={() => setTab('settings')}>
                <Avatar name={auth.user.name} size={40} round />
              </button>
            )}
          </div>
        </header>
        {body}
      </div>
    </LangContext.Provider>
  )
}
