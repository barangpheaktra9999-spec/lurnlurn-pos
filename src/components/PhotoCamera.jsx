import { useEffect, useRef, useState } from 'react'
import Modal from './Modal'
import Icon from './Icon'
import { useT } from '../i18n'
import { squareFromVideo } from '../utils/image'

// In-app camera for product photos: live preview with a square guide, big capture button.
// (Android's built-in "take photo" picker did not work inside the app, so we use the camera directly.)
export default function PhotoCamera({ onCapture, onClose }) {
  const { t } = useT()
  const video = useRef(null)
  const stream = useRef(null)
  const [facing, setFacing] = useState('environment')
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    let stopped = false
    setReady(false)
    ;(async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        })
        if (stopped) return s.getTracks().forEach((x) => x.stop())
        stream.current = s
        video.current.srcObject = s
        await video.current.play()
        setReady(true)
      } catch (e) {
        console.error(e)
        setError(true)
      }
    })()
    return () => {
      stopped = true
      stream.current?.getTracks().forEach((x) => x.stop())
    }
  }, [facing])

  function shoot() {
    try {
      onCapture(squareFromVideo(video.current))
    } catch (e) {
      console.error(e)
      setError(true)
    }
  }

  return (
    <Modal onClose={onClose}>
      <h2>{t('cameraTitle')}</h2>
      {error ? (
        <p className="err">{t('cameraError')}</p>
      ) : (
        <div className="photocam">
          <video ref={video} playsInline muted />
          <i className="photocam-guide" />
          <button type="button" className="torch" onClick={() => setFacing((f) => (f === 'environment' ? 'user' : 'environment'))}>
            <Icon name="scan" size={18} /> {t('cameraFlip')}
          </button>
        </div>
      )}
      {!error && (
        <button type="button" className="shutter" disabled={!ready} onClick={shoot} aria-label={t('shutter')}>
          <i />
        </button>
      )}
      <button type="button" className="btn ghost wide" onClick={onClose}>{t('close')}</button>
    </Modal>
  )
}
