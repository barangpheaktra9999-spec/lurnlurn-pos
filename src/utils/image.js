// Turns a photo from the camera/gallery into a small square JPEG (as a data URL).
// A 12-megapixel phone photo would fill the database, so we crop the centre and shrink it to ~320px.
export async function resizeToSquare(file, size = 320, quality = 0.82) {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('bad image'))
      el.src = url
    })
    const side = Math.min(img.naturalWidth, img.naturalHeight)
    const sx = (img.naturalWidth - side) / 2
    const sy = (img.naturalHeight - side) / 2
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff' // transparent PNGs become white instead of black
    ctx.fillRect(0, 0, size, size)
    ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size)
    return canvas.toDataURL('image/jpeg', quality)
  } finally {
    URL.revokeObjectURL(url)
  }
}

// Takes the centre square of the live camera picture and shrinks it (same result as resizeToSquare).
export function squareFromVideo(video, size = 320, quality = 0.82) {
  const w = video.videoWidth, h = video.videoHeight
  if (!w || !h) throw new Error('camera not ready')
  const side = Math.min(w, h)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, size, size)
  ctx.drawImage(video, (w - side) / 2, (h - side) / 2, side, side, 0, 0, size, size)
  return canvas.toDataURL('image/jpeg', quality)
}
