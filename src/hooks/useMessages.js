import { useEffect, useState } from 'react'
import * as repo from '../db/messageRepo'

export function useMessages() {
  const [messages, setMessages] = useState([])
  useEffect(() => repo.watchMessages(setMessages), [])
  const unread = messages.filter((m) => !m.read).length
  return { messages, unread, markRead: repo.markRead, markAllRead: repo.markAllRead }
}
