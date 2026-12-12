import { useMemo } from 'react'
import { makeQr } from '../utils/qr'

// Draws a QR code as crisp SVG on a white square (white also in dark mode, so phones can scan it).
export default function QrView({ text }) {
  const qr = useMemo(() => makeQr(text), [text])
  const q = 4 // quiet zone
  let d = ''
  qr.modules.forEach((row, y) =>
    row.forEach((dark, x) => { if (dark) d += `M${x + q} ${y + q}h1v1h-1z` }),
  )
  const n = qr.size + q * 2
  return (
    <svg className="qr" viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges" role="img" aria-label="QR">
      <rect width={n} height={n} fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  )
}
