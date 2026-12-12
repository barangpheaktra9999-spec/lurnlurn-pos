import { internalCode } from '../utils/barcode'
import DatePicker from './DatePicker'
import { askConfirm } from '../utils/dialog'
import { useState } from 'react'
import Modal from './Modal'
import BarcodeScanner from './BarcodeScanner'
import { useT } from '../i18n'
import Icon from './Icon'
import { Avatar } from './Avatar'
import { parseCents, centsToInput } from '../utils/money'
import PhotoCamera from './PhotoCamera'
import { resizeToSquare } from '../utils/image'
import { parseChoices, choicesToText } from '../utils/options'

// Add (product = null) or edit a product.
export default function ProductForm({ product, categories = [], onSave, onDelete, onClose, onLabel, onRestock }) {
  const { t } = useT()
  const [name, setName] = useState(product?.name ?? '')
  const [price, setPrice] = useState(product ? centsToInput(product.priceCents) : '')
  const [stock, setStock] = useState(product?.stock != null ? String(product.stock) : '')
  const [barcode, setBarcode] = useState(product?.barcode ?? '')
  const [scanning, setScanning] = useState(false)
  const [category, setCategory] = useState(product?.category ?? '')
  const [image, setImage] = useState(product?.image ?? '')
  const [photoErr, setPhotoErr] = useState(false)
  const [camera, setCamera] = useState(false)
  const [cost, setCost] = useState(product?.costCents != null ? centsToInput(product.costCents) : '')
  const [expiresAt, setExpiresAt] = useState(product?.expiresAt ?? '')
  const [supplier, setSupplier] = useState(product?.supplier ?? '')
  // option groups are edited as text: choices "S, M=+0.25, L=+0.50"
  const [groups, setGroups] = useState((product?.options ?? []).map((g) => ({ name: g.name, required: g.required, text: choicesToText(g.choices) })))
  const [invalid, setInvalid] = useState(false)

  // Photo from the camera or the gallery -> small square JPEG
  async function onPhoto(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      setImage(await resizeToSquare(file))
      setPhotoErr(false)
    } catch {
      setPhotoErr(true)
    }
  }

  function submit() {
    const priceCents = parseCents(price)
    const stockOk = stock.trim() === '' || /^\d{1,6}$/.test(stock.trim())
    const costCents = cost.trim() === '' ? undefined : parseCents(cost)
    if (!name.trim() || priceCents === null || !stockOk || costCents === null) return setInvalid(true)
    onSave({
      name: name.trim(),
      priceCents,
      stock: stock.trim() === '' ? null : parseInt(stock, 10),
      barcode: barcode.trim(),
      image,
      category: category.trim(),
      costCents, expiresAt, supplier: supplier.trim(),
      options: groups.map((g) => ({ name: g.name, required: g.required, choices: parseChoices(g.text) })),
    })
  }

  return (
    <Modal onClose={onClose}>
      <h2>{product ? t('editProduct') : t('addProduct')}</h2>
      <div className="photo-edit">
        <Avatar name={name || '?'} src={image} size={84} />
        <div className="photo-actions">
          <span className="muted">{t('photoLabel')}</span>
          <div className="row">
            <button type="button" className="btn ghost sm" onClick={() => setCamera(true)} data-testid="photo-camera">
              <Icon name="scan" size={18} /> {t('photoTake')}
            </button>
            <label className="btn ghost sm photo-pick">
              <Icon name="download" size={18} /> {t('photoUpload')}
              <input type="file" accept="image/*" hidden onChange={onPhoto} data-testid="photo-upload" />
            </label>
          </div>
          {image && <button type="button" className="linkbtn" onClick={() => setImage('')}>{t('photoRemove')}</button>}
          {photoErr && <span className="err">{t('photoBad')}</span>}
        </div>
      </div>
      <label htmlFor="pname">{t('name')}</label>
      <input id="pname" className="field" value={name} autoFocus onChange={(e) => setName(e.target.value)} />
      <label htmlFor="pcat">{t('category')}</label>
      <input id="pcat" className="field" list="cat-list" maxLength={30} value={category} onChange={(e) => setCategory(e.target.value)} />
      <datalist id="cat-list">{categories.map((c) => <option key={c} value={c} />)}</datalist>
      {categories.length > 0 && (
        <div className="catchips">
          {categories.map((c) => <button type="button" key={c} className={'catchip' + (category === c ? ' on' : '')} onClick={() => setCategory(c)}>{c}</button>)}
        </div>
      )}
      <label htmlFor="pprice">{t('price')}</label>
      <input id="pprice" className="field" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
      <label htmlFor="pstock">{t('stockLabel')}</label>
      <input id="pstock" className="field" inputMode="numeric" value={stock} onChange={(e) => setStock(e.target.value)} />
      <label htmlFor="pbar">{t('barcode')}</label>
      <div className="row">
        <input id="pbar" className="field" value={barcode} onChange={(e) => setBarcode(e.target.value)} />
        <button type="button" className="btn ghost" style={{ flex: 0.5 }} onClick={() => setScanning(true)}><Icon name="scan" size={20} /> {t('scan')}</button>
      </div>
      <div className="row" style={{ marginTop: 8 }}>
        <button type="button" className="btn ghost wide" onClick={() => setBarcode(internalCode(Date.now() % 1e10))}><Icon name="tag" size={18} /> {t('makeCode')}</button>
      </div>
      <label htmlFor="pcost">{t('costPrice')}</label>
      <input id="pcost" className="field" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} />
      <label htmlFor="pexp">{t('expiry')}</label>
      <DatePicker id="pexp" value={expiresAt} onChange={setExpiresAt} />
      <label htmlFor="psup">{t('supplier')}</label>
      <input id="psup" className="field" maxLength={60} value={supplier} onChange={(e) => setSupplier(e.target.value)} />
      <label>{t('options')}</label>
      {groups.map((g, i) => (
        <div className="optedit" key={i}>
          <div className="row">
            <input className="field" aria-label={t('groupName')} placeholder={t('groupName')} maxLength={30} value={g.name}
              onChange={(e) => setGroups(groups.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} />
            <button type="button" className={'catchip' + (g.required ? ' on' : '')} onClick={() => setGroups(groups.map((x, k) => (k === i ? { ...x, required: !x.required } : x)))}>{t('requiredGroup')}</button>
            <button type="button" className="icon-btn sm danger" aria-label={t('remove')} onClick={() => setGroups(groups.filter((_, k) => k !== i))}><Icon name="trash" size={16} /></button>
          </div>
          <input className="field" aria-label={t('choicesHint')} placeholder="S, M=+0.25, L=+0.50" value={g.text}
            onChange={(e) => setGroups(groups.map((x, k) => (k === i ? { ...x, text: e.target.value } : x)))} />
        </div>
      ))}
      <p className="muted">{t('choicesHint')}</p>
      <button type="button" className="btn ghost wide" onClick={() => setGroups([...groups, { name: '', required: false, text: '' }])}><Icon name="plus" size={18} /> {t('addGroup')}</button>
      {product && (
        <div className="row" style={{ marginTop: 8 }}>
          <button type="button" className="btn ghost" onClick={onRestock}><Icon name="box" size={18} /> {t('restock')}</button>
          <button type="button" className="btn ghost" onClick={onLabel}><Icon name="tag" size={18} /> {t('labels')}</button>
        </div>
      )}
      {invalid && <p className="err">{t('invalidInput')}</p>}
      <div className="row" style={{ marginTop: 16 }}>
        {product ? (
          <button className="btn danger" onClick={async () => (await askConfirm(t('confirmDelete'), { danger: true, okKey: 'delete' })) && onDelete()}>{t('delete')}</button>
        ) : (
          <button className="btn ghost" onClick={onClose}>{t('cancel')}</button>
        )}
        <button className="btn primary" onClick={submit}>{t('save')}</button>
      </div>
      {scanning && (
        <BarcodeScanner
          onDetect={(code) => { setBarcode(code); setScanning(false) }}
          onClose={() => setScanning(false)}
        />
      )}
      {camera && <PhotoCamera onCapture={(url) => { setImage(url); setPhotoErr(false); setCamera(false) }} onClose={() => setCamera(false)} />}
    </Modal>
  )
}
