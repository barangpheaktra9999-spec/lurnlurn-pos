// Turns a picture into ESC/POS bytes for a thermal (receipt) printer.
// Why a picture? Cheap printers have no Khmer font, so we print the whole invoice as an image.
// This is a pure function (no browser needed) so it can be unit tested.

const ESC = 0x1b
const GS = 0x1d
const BAND = 96 // rows per raster block: small blocks are safer for cheap printers

// imageData: { width, height, data } as returned by canvas getImageData (RGBA).
// Returns a Uint8Array to send to the printer.
export function rasterToEscPos({ width, height, data }, { threshold = 170, feed = 4, cut = true, label = false } = {}) {
  const bytesPerRow = Math.ceil(width / 8)
  const out = [ESC, 0x40] // ESC @  = reset printer

  for (let y0 = 0; y0 < height; y0 += BAND) {
    const rows = Math.min(BAND, height - y0)
    // GS v 0 m xL xH yL yH = print raster bit image
    out.push(GS, 0x76, 0x30, 0, bytesPerRow & 255, bytesPerRow >> 8, rows & 255, rows >> 8)
    for (let y = y0; y < y0 + rows; y++) {
      for (let bx = 0; bx < bytesPerRow; bx++) {
        let byte = 0
        for (let bit = 0; bit < 8; bit++) {
          const x = bx * 8 + bit
          if (x < width) {
            const i = (y * width + x) * 4
            const a = data[i + 3] / 255
            // brightness, with transparent = white
            const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) * a + 255 * (1 - a)
            if (lum < threshold) byte |= 0x80 >> bit // 1 = black dot
          }
        }
        out.push(byte)
      }
    }
  }
  if (label) {
    out.push(0x0c) // FF = advance to the next sticker gap (label printers)
    return Uint8Array.from(out)
  }
  out.push(ESC, 0x64, feed) // ESC d n = feed n lines
  if (cut) out.push(GS, 0x56, 0x42, 0) // partial cut (printers without a cutter ignore it)
  return Uint8Array.from(out)
}

// Binary -> base64 text (the native plugin receives text).
export function toBase64(bytes) {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}
