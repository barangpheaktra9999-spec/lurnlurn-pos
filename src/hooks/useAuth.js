import { useEffect, useState } from 'react'
import * as repo from '../db/userRepo'

// users: undefined while loading. user: the logged-in person (kept in memory only).
export function useAuth() {
  const [users, setUsers] = useState(undefined)
  const [userId, setUserId] = useState(null)
  useEffect(() => repo.watchUsers(setUsers), [])

  const user = users?.find((u) => u.id === userId) ?? null

  return {
    users, user,
    isOwner: user?.role === 'owner',
    login: (u, pin) => {
      if (!repo.pinMatches(u, pin)) return false
      setUserId(u.id)
      return true
    },
    logout: () => setUserId(null),
    addUser: async (data) => {
      const id = await repo.addUser(data)
      return id
    },
    removeUser: repo.removeUser,
    // First run: create the owner and log in straight away.
    createOwner: async (data) => setUserId(await repo.addUser({ ...data, role: 'owner' })),
  }
}
