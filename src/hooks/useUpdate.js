import { useCallback, useEffect, useRef, useState } from 'react'
import { checkForUpdate } from '../utils/update'

const SIX_HOURS = 6 * 60 * 60 * 1000

// Checks for a new app version (when online) and remembers what the user dismissed.
// status: 'idle' | 'checking' | 'available' | 'uptodate' | 'error' | 'nourl'
export function useUpdate(settings, setSetting) {
  const [state, setState] = useState({ status: 'idle', latest: null, reason: '' })
  const busy = useRef(false)

  const check = useCallback(async () => {
    if (!settings.updateUrl) return setState({ status: 'nourl', latest: null, reason: '' })
    if (busy.current) return
    busy.current = true
    setState((s) => ({ ...s, status: 'checking' }))
    const r = await checkForUpdate(settings.updateUrl)
    busy.current = false
    if (!r.ok) return setState({ status: 'error', latest: null, reason: r.reason })
    setSetting('updateCheckedAt', Date.now())
    setState({ status: r.available ? 'available' : 'uptodate', latest: r.latest, reason: '' })
  }, [settings.updateUrl, setSetting])

  // Quiet automatic check when the app opens (at most every 6 hours, only if a link is set).
  useEffect(() => {
    if (!settings.updateUrl || !navigator.onLine) return
    if (Date.now() - (settings.updateCheckedAt || 0) < SIX_HOURS) return
    check()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.updateUrl])

  const available = state.status === 'available' ? state.latest : null
  const showBanner = !!available && (available.mandatory || settings.updateDismissed !== available.version)
  return { ...state, check, available, showBanner, dismiss: () => available && setSetting('updateDismissed', available.version) }
}
