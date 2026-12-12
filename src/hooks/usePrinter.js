import { useCallback, useState } from 'react'
import { canPrintBluetooth, printSale, printErrorKey } from '../utils/printer'

// Prints a sale on the saved Bluetooth printer.
// state: 'idle' | 'printing' | 'ok' | 'error' | 'setup' (no printer chosen) | 'unsupported' (browser)
export function usePrinter(settings) {
  const [state, setState] = useState({ status: 'idle', errKey: '' })

  const print = useCallback(async (sale, shop) => {
    if (!canPrintBluetooth()) { setState({ status: 'unsupported', errKey: '' }); return false }
    if (!settings.printerAddress) { setState({ status: 'setup', errKey: '' }); return false }
    setState({ status: 'printing', errKey: '' })
    try {
      await printSale({ sale, rate: settings.rate, shop, address: settings.printerAddress, paper: settings.paperMm })
      setState({ status: 'ok', errKey: '' })
      return true
    } catch (e) {
      console.error(e)
      setState({ status: 'error', errKey: printErrorKey(e) })
      return false
    }
  }, [settings.printerAddress, settings.paperMm, settings.rate])

  return { ...state, print }
}
