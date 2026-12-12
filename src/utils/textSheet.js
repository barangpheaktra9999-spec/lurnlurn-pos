// Draws a plain black & white text sheet (used for the Z-report and the shopping list) onto a canvas.
// rows: [{ left, right, size, weight, center, gap, line }]  line = draw a dashed line instead of text.
const FONT = '"Kantumruy Pro", "Noto Sans Khmer", system-ui, sans-serif'

export function drawTextSheet(canvas, rows, width = 384) {
  const PAD = 12
  const measure = document.createElement('canvas').getContext('2d')
  const heightOf = (r) => (r.line ? 10 : (r.size || 14) + 8 + (r.gap || 0))
  const height = PAD * 2 + rows.reduce((n, r) => n + heightOf(r), 0)
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#000'
  ctx.textBaseline = 'top'
  let y = PAD
  rows.forEach((r) => {
    if (r.line) {
      ctx.strokeStyle = '#000'
      ctx.setLineDash([5, 3])
      ctx.beginPath(); ctx.moveTo(PAD, y + 4); ctx.lineTo(width - PAD, y + 4); ctx.stroke()
    } else {
      const size = r.size || 14
      ctx.font = `${r.weight || 400} ${size}px ${FONT}`
      if (r.center) { ctx.textAlign = 'center'; ctx.fillText(r.left, width / 2, y) }
      else {
        ctx.textAlign = 'right'
        if (r.right != null) ctx.fillText(String(r.right), width - PAD, y)
        const rw = r.right != null ? ctx.measureText(String(r.right)).width + 8 : 0
        ctx.textAlign = 'left'
        let text = String(r.left)
        while (text.length > 1 && ctx.measureText(text).width > width - PAD * 2 - rw) text = text.slice(0, -1)
        ctx.fillText(text, PAD, y)
      }
    }
    y += heightOf(r)
  })
  void measure
}
