import { useCallback, useState } from 'react'
import { canPrintBluetooth, printSale, printCanvas, printStickers, printErrorKey } from '../utils/printer'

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

// Same states, but prints any canvas (a label, the Z-report) instead of a sale.
export function usePrinterRaw(settings) {
  const [state, setState] = useState({ status: 'idle', errKey: '' })
  const print = useCallback(async (canvas) => {
    if (!canPrintBluetooth()) { setState({ status: 'unsupported', errKey: '' }); return false }
    if (!settings.printerAddress) { setState({ status: 'setup', errKey: '' }); return false }
    setState({ status: 'printing', errKey: '' })
    try {
      await printCanvas(canvas, settings.printerAddress)
      setState({ status: 'ok', errKey: '' })
      return true
    } catch (e) {
      console.error(e)
      setState({ status: 'error', errKey: printErrorKey(e) })
      return false
    }
  }, [settings.printerAddress])
  // many stickers in one job
  const printMany = useCallback(async (canvases) => {
    if (!canPrintBluetooth()) { setState({ status: 'unsupported', errKey: '' }); return false }
    if (!settings.printerAddress) { setState({ status: 'setup', errKey: '' }); return false }
    setState({ status: 'printing', errKey: '' })
    try {
      await printStickers(canvases, settings.printerAddress)
      setState({ status: 'ok', errKey: '' })
      return true
    } catch (e) {
      console.error(e)
      setState({ status: 'error', errKey: printErrorKey(e) })
      return false
    }
  }, [settings.printerAddress])
  return { ...state, printCanvas: print, printMany }
}
