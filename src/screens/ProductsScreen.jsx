import { useState } from 'react'
import { useT } from '../i18n'
import { formatUsd, formatRiel } from '../utils/money'
import Icon from '../components/Icon'
import { Avatar } from '../components/Avatar'
import EmptyState from '../components/EmptyState'
import ProductForm from '../components/ProductForm'
import ImportModal from '../components/ImportModal'
import StickerModal from '../components/StickerModal'
import RestockModal from '../components/RestockModal'
import StockToolsModal from '../components/StockToolsModal'
import { expiryState } from '../utils/expiry'

export default function ProductsScreen({ products, settings, actions, user }) {
  const { t } = useT()
  const [form, setForm] = useState(null) // null = closed, {} = add, product = edit
  const [query, setQuery] = useState('')
  const [tool, setTool] = useState(null) // 'import' | 'stock' | 'stickers' | 'restock'

  async function save(data) {
    if (form.id) await actions.updateProduct(form.id, data)
    else await actions.addProduct(data)
    setForm(null)
  }
  async function remove() {
    await actions.removeProduct(form.id)
    setForm(null)
  }

  const categories = [...new Set(products.map((p) => p.category).filter(Boolean))].sort()
  const q = query.trim().toLowerCase()
  const shown = products.filter((p) => !q || p.name.toLowerCase().includes(q) || (p.barcode || '').includes(q) || (p.category || '').toLowerCase().includes(q))

  return (
    <>
      {products.length > 0 && (
        <div className="toolbar">
          <label className="search">
            <Icon name="search" size={19} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('search')} aria-label={t('search')} />
          </label>
          <span className="count-pill">{products.length}</span>
          <button className="icon-btn scan" aria-label={t('stockTools')} onClick={() => setTool('stock')}><Icon name="list" size={22} /></button>
        </div>
      )}
      <div className="metabar">
        <button className="pill" onClick={() => setTool('import')}><Icon name="download" size={14} /> {t('importCsv')}</button>
        {products.length > 0 && <button className="pill" onClick={() => setTool('stickers')}><Icon name="tag" size={14} /> {t('stickers')}</button>}
      </div>
      <div className="screen-body pad">
        {products.length === 0 && (
          <EmptyState icon="box" title={t('noProducts')} hint={t('noProductsHint')} action={t('addFirst')} onAction={() => setForm({})} />
        )}
        {products.length > 0 && shown.length === 0 && <EmptyState icon="search" title={t('noResults')} />}
        {shown.map((p) => {
          const low = p.stock != null && p.stock <= settings.lowStockAt
          const out = p.stock != null && p.stock < 1
          return (
            <button className="item prow" key={p.id} onClick={() => setForm(p)} aria-label={t('edit') + ' ' + p.name}>
              <Avatar name={p.name} src={p.image} size={56} />
              <div className="grow">
                <div className="t">{p.name}</div>
                <div className="s"><b className="accent">{formatUsd(p.priceCents)}</b> · {formatRiel(p.priceCents, settings.rate)}</div>
                <div className="chips">
                  {p.stock != null && (
                    <span className={'stockpill' + (out ? ' out' : low ? ' low' : '')}>{out ? t('outOfStock') : `${t('stock')} ${p.stock}`}</span>
                  )}
                  {expiryState(p.expiresAt).state === 'expired' && <span className="stockpill out">{t('expiredTag')}</span>}
                  {expiryState(p.expiresAt).state === 'soon' && <span className="stockpill low">{t('expiresOn')} {p.expiresAt}</span>}
                  {p.category && <span className="stockpill cat"><Icon name="tag" size={12} /> {p.category}</span>}
                  {p.barcode && <span className="stockpill plain"><Icon name="scan" size={12} /> {p.barcode}</span>}
                </div>
              </div>
              <Icon name="chevronRight" size={20} className="chev" />
            </button>
          )
        })}
      </div>
      {products.length > 0 && <button className="fab" aria-label={t('addProduct')} onClick={() => setForm({})}><Icon name="plus" size={28} strokeWidth={2.3} /></button>}
      {form && (
        <ProductForm
          product={form.id ? form : null} categories={categories} onSave={save} onDelete={remove} onClose={() => setForm(null)}
          onRestock={() => setTool('restock')}
        />
      )}
      {tool === 'import' && <ImportModal products={products} onImport={(list) => actions.importProducts(list, user)} onClose={() => setTool(null)} />}
      {tool === 'stock' && <StockToolsModal products={products} settings={settings} onClose={() => setTool(null)} />}
      {tool === 'stickers' && (
        <StickerModal
          products={products} settings={settings} onClose={() => setTool(null)}
          onAssignCodes={async (list) => { for (const { id, code } of list) { const p = products.find((x) => x.id === id); await actions.updateProduct(id, { ...p, barcode: code }) } }}
        />
      )}
      {tool === 'restock' && form?.id && <RestockModal product={form} onSave={(r) => actions.restock(r, user)} onClose={() => { setTool(null); setForm(null) }} />}
    </>
  )
}
