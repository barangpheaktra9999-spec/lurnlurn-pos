import { useEffect, useState } from 'react'
import * as repo from '../db/shiftRepo'

// shift: undefined while loading, null when none is open, or the open shift.
export function useShift() {
  const [shift, setShift] = useState(undefined)
  useEffect(() => repo.watchOpenShift(setShift), [])
  return { shift, openShift: repo.openShift, closeShift: repo.closeShift }
}
