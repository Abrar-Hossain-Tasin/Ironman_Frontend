'use client'

import { useCallback, useEffect, useState } from 'react'
import { BellOff, CheckCheck } from 'lucide-react'
import { plainButton } from '@/components/ui/form'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { momentText } from '@/lib/days'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { cn } from '@/lib/utils'
import type { NotificationResponse } from '@/types'

/** What a message is about, by the word of the backend (MessageKind). */
const about: Record<string, string> = {
  order_created: 'Order', order_status: 'Order', pickup: 'Pickup', delivery_planned: 'Return', delivery: 'On the way', payment: 'Payment',
  issue_updated: 'Report', stop: 'Visit', bag: 'Bag', ironing: 'Ironing', stain: 'Stain', account: 'Account', broadcast: 'Announcements'
}

export function NotificationsView() {
  const [all, setAll] = useState<NotificationResponse[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [onlyNew, setOnlyNew] = useState(false)
  const { busy, run } = useAction()

  const load = useCallback(async () => {
    try {
      setAll(await apiFetch<NotificationResponse[]>('/notifications'))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The messages could not be loaded.')
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 30)

  const markAll = () =>
    run(async () => {
      await apiFetch('/notifications/read-all', { method: 'PUT' })
      setAll((now) => now && now.map((one) => ({ ...one, read: true })))
    })
  const markOne = (id: string) =>
    run(async () => {
      await apiFetch(`/notifications/${id}/read`, { method: 'PUT' })
      setAll((now) => now && now.map((one) => (one.id === id ? { ...one, read: true } : one)))
    })

  if (!all) return error ? <p className="note-bad font-bold">{error}</p> : <TableSkeleton />
  const unread = all.filter((one) => !one.read)
  const shown = onlyNew ? unread : all

  return (
    <div className="max-w-3xl">
      {unread.length ? (
        <div className="mb-5 flex flex-wrap gap-3">
          <button type="button" aria-pressed={onlyNew} onClick={() => setOnlyNew(!onlyNew)} className={plainButton}>
            Unread only ({unread.length})
          </button>
          <button type="button" disabled={busy} onClick={() => void markAll()} className={plainButton}>
            <CheckCheck className="h-5 w-5" aria-hidden />
            Mark all as read
          </button>
        </div>
      ) : null}
      {shown.length ? (
        <ul className="card lines px-5">
          {shown.map((one) => (
            <li key={one.id} className="flex items-start gap-3 py-4">
              <span className={cn('mt-2 h-2.5 w-2.5 flex-none rounded-full', one.read ? 'bg-soft-line' : 'bg-ironman-red')} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className={one.read ? undefined : 'font-bold'} translate="no">
                  {one.title}
                </p>
                <p className="mt-0.5 text-sm text-muted" translate="no">
                  {one.body}
                </p>
                <div className="mt-1 flex items-center justify-between gap-3">
                  <p className="text-xs text-muted">
                    <span>{about[one.type] ?? 'Message'}</span>, <span>{momentText(one.createdAt)}</span>
                  </p>
                  {one.read ? null : (
                    <button type="button" disabled={busy} onClick={() => void markOne(one.id)} className="btn-text -my-2 flex-none">
                      Mark as read
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="card grid justify-items-center gap-3 p-8 text-center">
          <span className="tile">
            <BellOff className="h-5 w-5" aria-hidden />
          </span>
          <p className="font-bold">{all.length ? 'You have no unread notifications.' : 'There are no notifications yet.'}</p>
        </div>
      )}
    </div>
  )
}
