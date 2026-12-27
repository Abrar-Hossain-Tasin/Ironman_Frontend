'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Bell } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { whenRead } from '@/lib/messages'
import { useRefresh } from '@/lib/use-refresh'
import type { NotificationResponse } from '@/types'

/** How many messages are new. They are read on their own page. */
export function NotificationBell() {
  const token = useAuthStore((state) => state.accessToken)
  const [unread, setUnread] = useState(0)

  async function load() {
    if (!token) return
    try {
      const all = await apiFetch<NotificationResponse[]>('/notifications')
      setUnread(all.filter((one) => !one.read).length)
    } catch {
      // Without internet the bell keeps the number that it has
    }
  }

  useEffect(() => {
    void load()
    return whenRead(() => void load())
    // Again only for another person
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  useRefresh(load, 30, Boolean(token))

  if (!token) return null

  return (
    <Link href="/notifications" aria-label={unread > 0 ? `${unread} unread notifications` : 'Notifications'} className="btn-round relative">
      <Bell className="h-5 w-5" aria-hidden />
      {unread > 0 ? (
        <span className="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full bg-ironman-red px-1 text-xs font-bold text-white" aria-hidden>
          {unread > 9 ? '9+' : unread}
        </span>
      ) : null}
    </Link>
  )
}
