// Android back button support. The WebView's "back" walks browser history, and with no
// history it closes the app. So every open layer (modal, dialog, non-Sell tab) pushes one
// history entry; "back" then closes the top layer instead of leaving the app.
const stack = []
let ignore = 0 // popstates we caused ourselves (when a layer closed by code)

export function pushLayer(handler) {
  stack.push(handler)
  history.pushState({ layer: true }, '')
}

export function removeLayer(handler) {
  const i = stack.indexOf(handler)
  if (i < 0) return // already closed by the back button
  stack.splice(i, 1)
  ignore++
  history.back()
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (ignore > 0) { ignore--; return }
    const handler = stack.pop()
    if (!handler) return
    // a handler returning false means "stay open": put the entry back
    if (handler() === false) pushLayer(handler)
  })
}
