import { useEffect, useRef } from 'react'
import { pushLayer, removeLayer } from '../utils/backStack'

// While `active`, the phone's back button calls onBack instead of leaving the app.
// onBack may return false to ignore the press.
export function useBackLayer(active, onBack) {
  const ref = useRef(onBack)
  ref.current = onBack
  useEffect(() => {
    if (!active) return
    const handler = () => ref.current?.()
    pushLayer(handler)
    return () => removeLayer(handler)
  }, [active])
}
