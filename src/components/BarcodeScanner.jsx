import { useEffect, useRef, useState } from 'react'
import Modal from './Modal'
import Icon from './Icon'
import { useT } from '../i18n'

// Barcode formats shops use (EAN/UPC on products, Code 128/39, QR).
async function loadZxing() {
  const [browser, lib] = await Promise.all([import('@zxing/browser'), import('@zxing/library')])
  const hints = new Map()
  hints.set(lib.DecodeHintType.POSSIBLE_FORMATS, [
    lib.BarcodeFormat.EAN_13, lib.BarcodeFormat.EAN_8, lib.BarcodeFormat.UPC_A, lib.BarcodeFormat.UPC_E,
    lib.BarcodeFormat.CODE_128, lib.BarcodeFormat.CODE_39, lib.BarcodeFormat.ITF, lib.BarcodeFormat.QR_CODE,
  ])
  hints.set(lib.DecodeHintType.TRY_HARDER, true)
  return new browser.BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 120 })
}

// Scans with the phone camera. Ways to get a code:
//  1. live camera - the browser's BarcodeDetector, or ZXing when that is missing (Android WebView),
//  2. "Take photo" - the phone's own camera app (autofocus, full resolution), then ZXing reads the photo,
//  3. typing it, or a USB/Bluetooth scanner that "types" into the box.
// onDetect(code) is called for every new code; the parent decides when to close.
export default function BarcodeScanner({ onDetect, onClose }) {
  const { t } = useT()
  const video = useRef(null)
  const last = useRef({ code: '', at: 0 })
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [ready, setReady] = useState(false)
  const [torchOn, setTorchOn] = useState(false)
  const [torchMsg, setTorchMsg] = useState('')

  function found(code) {
    const now = Date.now()
    // ignore the same code seen again within 2 seconds
    if (code === last.current.code && now - last.current.at < 2000) return
    last.current = { code, at: now }
    navigator.vibrate?.(30)
    setError('')
    onDetect(code)
  }

  // Called once the camera is running: autofocus, torch, resolution text.
  async function cameraReady(engine) {
    setReady(true)
    const track = video.current?.srcObject?.getVideoTracks?.()[0]
    if (track) {
      try { await track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }) } catch { /* not supported */ }
    }
    const v = video.current
    setInfo(`${engine} · ${v?.videoWidth || '?'}×${v?.videoHeight || '?'}`)
  }

  useEffect(() => {
    let stopped = false
    let cleanup = () => {}

    async function startNative() {
      const detector = new window.BarcodeDetector()
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      if (stopped) return stream.getTracks().forEach((tr) => tr.stop())
      video.current.srcObject = stream
      await video.current.play()
      await cameraReady('native')
      const timer = setInterval(async () => {
        try {
          const r = await detector.detect(video.current)
          if (r[0]) found(r[0].rawValue)
        } catch { /* frame not ready yet */ }
      }, 250)
      cleanup = () => { clearInterval(timer); stream.getTracks().forEach((tr) => tr.stop()) }
    }

    async function startZxing() {
      const reader = await loadZxing()
      if (stopped) return
      const controls = await reader.decodeFromConstraints(
        { video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } },
        video.current,
        (result) => { if (result) found(result.getText()) },
      )
      if (stopped) return controls.stop()
      await cameraReady('zxing')
      cleanup = () => controls.stop()
    }

    const start = 'BarcodeDetector' in window ? startNative : startZxing
    start().catch((e) => {
      console.error(e)
      // show the real reason so it is easy to report (NotAllowedError = permission denied, etc.)
      if (!stopped) setError(`${t('cameraError')} (${e?.name || e?.message || 'error'})`)
    })
    return () => { stopped = true; cleanup() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Flashlight: try the standard way first, then the older ImageCapture way.
  async function toggleTorch() {
    const track = video.current?.srcObject?.getVideoTracks?.()[0]
    const on = !torchOn
    setTorchMsg('')
    if (!track) return setTorchMsg(t('torchFail'))
    const attempts = [
      () => track.applyConstraints({ advanced: [{ torch: on }] }),
      () => new window.ImageCapture(track).setOptions({ torch: on }),
      () => track.applyConstraints({ torch: on }),
    ]
    for (const attempt of attempts) {
      try {
        await attempt()
        setTorchOn(on)
        // Chrome accepts the command even when the camera has no torch, so check the camera really reports one.
        const reports = track.getCapabilities?.().torch || track.getSettings?.().torch !== undefined
        if (on && !reports) setTorchMsg(t('torchUnsure'))
        return
      } catch { /* try the next way */ }
    }
    setTorchMsg(t('torchFail'))
  }

  // Photo from the phone's own camera app -> read the barcode in the picture.
  async function onPhoto(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const url = URL.createObjectURL(file)
    try {
      const reader = await loadZxing()
      const result = await reader.decodeFromImageUrl(url)
      found(result.getText())
    } catch (err) {
      console.error(err)
      setError(t('photoNoCode'))
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  function submit(e) {
    e.preventDefault()
    if (text.trim()) found(text.trim())
    setText('')
  }

  return (
    <Modal onClose={onClose}>
      <h2>{t('scanTitle')}</h2>
      <div className="scanbox">
        <video ref={video} className="video" muted playsInline autoPlay />
        <div className="scan-frame"><i /><i /><i /><i /><span /></div>
        {!ready && !error && <div className="scan-wait"><Icon name="scan" size={26} /></div>}
        <button type="button" className={'torch' + (torchOn ? ' on' : '')} aria-label={torchOn ? t('torchOff') : t('torchOn')} aria-pressed={torchOn} onClick={toggleTorch}>
          <Icon name="bolt" size={20} /> {torchOn ? t('torchOff') : t('torchOn')}
        </button>
      </div>
      <p className="scan-info">{error ? '' : ready ? `${t('scanTip')} · ${info}` : t('scanning')}</p>
      {error && <p className="err">{error}</p>}
      {torchMsg && <p className="err">{torchMsg}</p>}

      <label className="btn primary wide photo-btn">
        <Icon name="scan" size={20} /> {t('takePhoto')}
        <input type="file" accept="image/*" capture="environment" onChange={onPhoto} hidden />
      </label>

      <form className="row" onSubmit={submit} style={{ marginTop: 10 }}>
        <input className="field" aria-label={t('typeCode')} placeholder={t('typeCode')} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn ghost" style={{ flex: 0.5 }}>{t('ok')}</button>
      </form>
      <button className="btn ghost wide" onClick={onClose}>{t('close')}</button>
    </Modal>
  )
}
