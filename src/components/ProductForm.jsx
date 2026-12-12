import { useState } from 'react'
import Modal from './Modal'
import BarcodeScanner from './BarcodeScanner'
import { useT } from '../i18n'
import Icon from './Icon'
import { Avatar } from './Avatar'
import { parseCents, centsToInput } from '../utils/money'
import { resizeToSquare } from '../utils/image'

// Add (product = null) or edit a product.
export default function ProductForm({ product, categories = [], onSave, onDelete, onClose }) {
  const { t } = useT()
  const [name, setName] = useState(product?.name ?? '')
  const [price, setPrice] = useState(product ? centsToInput(product.priceCents) : '')
  const [stock, setStock] = useState(product?.stock != null ? String(product.stock) : '')
  const [barcode, setBarcode] = useState(product?.barcode ?? '')
  const [scanning, setScanning] = useState(false)
  const [category, setCategory] = useState(product?.category ?? '')
  const [image, setImage] = useState(product?.image ?? '')
  const [photoErr, setPhotoErr] = useState(false)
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
    if (!name.trim() || priceCents === null || !stockOk) return setInvalid(true)
    onSave({
      name: name.trim(),
      priceCents,
      stock: stock.trim() === '' ? null : parseInt(stock, 10),
      barcode: barcode.trim(),
      image,
      category: category.trim(),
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
            <label className="btn ghost sm photo-pick">
              <Icon name="scan" size={18} /> {t('photoTake')}
              <input type="file" accept="image/*" capture="environment" hidden onChange={onPhoto} data-testid="photo-camera" />
            </label>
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
        <button className="btn ghost" style={{ flex: 0.5 }} onClick={() => setScanning(true)}><Icon name="scan" size={20} /> {t('scan')}</button>
      </div>
      {invalid && <p className="err">{t('invalidInput')}</p>}
      <div className="row" style={{ marginTop: 16 }}>
        {product ? (
          <button className="btn danger" onClick={() => window.confirm(t('confirmDelete')) && onDelete()}>{t('delete')}</button>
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
    </Modal>
  )
}
