import { useMemo } from 'react'
import { accountStatus } from '../utils/account'
import * as repo from '../db/accountRepo'

// The company service account + its status (active / soon / grace / overdue).
export function useAccount(settings) {
  const account = settings.account || null
  const status = useMemo(() => accountStatus(account), [account])
  return { account, status, loadDemo: repo.loadDemo, clearDemo: repo.clearDemo }
}
