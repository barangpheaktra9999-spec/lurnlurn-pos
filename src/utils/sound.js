// Small sounds made with the Web Audio API (no sound files needed, works offline).
// Browsers only allow sound after the user has touched the screen, so unlockAudio() runs on the first tap.
let ctx = null

function getCtx() {
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  if (!ctx) ctx = new AC()
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

export function unlockAudio() {
  getCtx()
}

// One soft note. start = seconds from now.
function note(c, freq, start, length, volume = 0.25, type = 'sine') {
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.value = freq
  const t0 = c.currentTime + start
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(volume, t0 + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + length)
  o.connect(g).connect(c.destination)
  o.start(t0)
  o.stop(t0 + length + 0.05)
}

// Payment finished: a cheerful rising "ka-ching" (C5 E5 G5 C6)
export function playSuccess() {
  const c = getCtx()
  if (c) {
    ;[523.25, 659.25, 783.99].forEach((f, i) => note(c, f, i * 0.1, 0.22))
    note(c, 1046.5, 0.32, 0.5, 0.28)
  }
  navigator.vibrate?.([60, 40, 90])
}

// Barcode read: a short shop-scanner "beep"
export function playBeep() {
  const c = getCtx()
  if (c) note(c, 1800, 0, 0.12, 0.2, 'square')
  navigator.vibrate?.(30)
}
