// Save / share the invoice picture. Inside the Android app we use our own native plugin (the WebView can not
// download or share files by itself). In a normal browser we use the standard web ways.
import { Capacitor, registerPlugin } from '@capacitor/core'

const FileShare = registerPlugin('FileShare')
const native = () => Capacitor.isNativePlatform()
const b64 = (canvas) => canvas.toDataURL('image/png').split(',')[1]
const blobOf = (canvas) => new Promise((res) => canvas.toBlob(res, 'image/png'))

function webDownload(blob, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}

// returns 'saved' (file is in Downloads) or 'done'
export async function downloadImage(canvas, name) {
  if (native()) {
    try {
      await FileShare.save({ data: b64(canvas), name, mime: 'image/png' })
      return 'saved'
    } catch {
      await FileShare.share({ data: b64(canvas), name, mime: 'image/png' }) // old Android: let the user pick where to put it
      return 'done'
    }
  }
  webDownload(await blobOf(canvas), name)
  return 'done'
}

export async function shareImage(canvas, name, title) {
  if (native()) return FileShare.share({ data: b64(canvas), name, mime: 'image/png', title })
  const file = new File([await blobOf(canvas)], name, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }) } catch { /* user cancelled */ }
  } else webDownload(file, name)
}

// PDF: made natively in the app; in a browser we open the print dialog (Save as PDF).
export async function savePdf(canvas, name, title) {
  if (native()) {
    try {
      await FileShare.pdf({ data: b64(canvas), name, mode: 'save' })
      return 'saved'
    } catch {
      await FileShare.pdf({ data: b64(canvas), name, mode: 'share', title })
      return 'done'
    }
  }
  window.print()
  return 'done'
}
