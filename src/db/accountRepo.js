import { saveSetting } from './settingsRepo'
import { db } from './db'
import { validateAccount, demoAccount, demoMessages } from '../utils/account'
import { receiveMessage } from './messageRepo'

// The service account (plan, expiry, payment details) is stored with the settings, so it
// works offline and is included in backups. The backend calls saveAccount() after each sync.
export function saveAccount(raw) {
  return saveSetting('account', validateAccount(raw))
}

export const clearAccount = () => saveSetting('account', null)

// Sample data so the screens can be shown before the backend exists.
export async function loadDemo() {
  await saveAccount(demoAccount())
  for (const m of demoMessages()) await receiveMessage(m)
}

export async function clearDemo() {
  await clearAccount()
  await db.messages.where('serverId').startsWith('demo-').delete()
}
