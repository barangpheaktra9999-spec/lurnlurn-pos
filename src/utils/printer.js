// Bluetooth thermal printing. Works only inside the Android app (needs the native BtPrinter plugin).
import { Capacitor, registerPlugin } from '@capacitor/core'
import { drawReceipt, loadReceiptFonts } from './receipt'
import { rasterToEscPos, toBase64 } from './escpos'

const BtPrinter = registerPlugin('BtPrinter')

export const canPrintBluetooth = () => Capacitor.isNativePlatform()

// 58 mm paper = 384 dots, 80 mm paper = 576 dots
export const dotsForPaper = (mm) => (Number(mm) === 80 ? 576 : 384)

// Paired Bluetooth devices: [{ name, address }]. Rejects with a short code ('permission', 'off', ...).
export async function listPrinters() {
  const res = await BtPrinter.list()
  return res.devices || []
}

// Draws the invoice at exact printer width, converts to ESC/POS and sends it.
export async function printSale({ sale, rate, shop, address, paper }) {
  await loadReceiptFonts()
  const width = dotsForPaper(paper)
  const canvas = document.createElement('canvas')
  drawReceipt(canvas, { sale, rate, shop }, { width, scale: 1 })
  const img = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
  await BtPrinter.print({ address, data: toBase64(rasterToEscPos(img)) })
}

// Sends any black & white canvas (a label, the Z-report) to the saved printer.
export async function printCanvas(canvas, address) {
  const img = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
  await BtPrinter.print({ address, data: toBase64(rasterToEscPos(img)) })
}

// Sends many sticker canvases as ONE job (each ends with a form feed to the next sticker).
export async function printStickers(canvases, address) {
  const parts = canvases.map((c) => rasterToEscPos(c.getContext('2d').getImageData(0, 0, c.width, c.height), { label: true }))
  const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  parts.forEach((p) => { all.set(p, at); at += p.length })
  await BtPrinter.print({ address, data: toBase64(all) })
}

// Short, friendly error key for the UI (see i18n printErr*).
export function printErrorKey(e) {
  const m = String(e?.message || e || '')
  if (m.includes('permission')) return 'printErrPermission'
  if (m.includes('off')) return 'printErrOff'
  if (m.includes('connect')) return 'printErrConnect'
  return 'printErrGeneric'
}
