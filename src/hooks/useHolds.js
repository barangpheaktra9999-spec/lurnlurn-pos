import { useEffect, useState } from 'react'
import * as repo from '../db/holdRepo'

export function useHolds() {
  const [holds, setHolds] = useState([])
  useEffect(() => repo.watchHolds(setHolds), [])
  return { holds, saveHold: repo.saveHold, removeHold: repo.removeHold }
}
