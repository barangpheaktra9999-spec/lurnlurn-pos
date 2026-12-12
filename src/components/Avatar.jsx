// Product picture, or a colored initial tile when there is no picture.
// The color comes from the name, so a product always looks the same.
function hue(text) {
  let h = 0
  for (const ch of text) h = (h * 31 + ch.codePointAt(0)) % 360
  return h
}

export function Avatar({ name, src, size = 44, round = false, className = '' }) {
  const radius = round ? '50%' : size * 0.32
  if (src) {
    return <img className={'avatar photo ' + className} src={src} alt="" width={size} height={size} style={{ width: size, height: size, borderRadius: radius }} />
  }
  const initial = (Array.from(name.trim())[0] || '?').toUpperCase()
  return (
    <span
      className={'avatar ' + className} aria-hidden="true"
      style={{ '--h': hue(name), width: size, height: size, fontSize: size * 0.42, borderRadius: radius }}
    >
      {initial}
    </span>
  )
}
