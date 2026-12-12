import { useEffect, useState } from 'react'
import * as repo from '../db/settingsRepo'

export function useSettings() {
  const [settings, setSettings] = useState(repo.DEFAULT_SETTINGS)
  useEffect(() => repo.watchSettings(setSettings), [])
  return { settings, setSetting: repo.saveSetting }
}
