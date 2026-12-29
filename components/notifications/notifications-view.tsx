'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { BellOff, CheckCheck, ChevronRight, ExternalLink } from 'lucide-react'
import { useLocale } from 'next-intl'
import { plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { momentText } from '@/lib/days'
import { messagePage } from '@/lib/message-page'
import { markRead } from '@/lib/messages'
import { isApp } from '@/lib/phone'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { cn } from '@/lib/utils'
import type { NotificationResponse } from '@/types'

/** What a message is about, by the word of the backend (MessageKind). */
const about: Record<string, string> = {
  order_created: 'Order', order_status: 'Order', pickup: 'Pickup', delivery_planned: 'Return', delivery: 'On the way', payment: 'Payment',
  issue_updated: 'Report', stop: 'Visit', bag: 'Bag', ironing: 'Ironing', stain: 'Stain', decision: 'To decide', account: 'Account', broadcast: 'Announcements'
}

/** All messages. A tap opens the order or the page that a message is about. With ?open= one of them does that by itself, for example from a mail. */
export function NotificationsView() {
  const [all, setAll] = useState<NotificationResponse[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [onlyNew, setOnlyNew] = useState(false)
  const language = useLocale()
  const { busy, run } = useAction()
  const router = useRouter()
  const user = useAuthStore((state) => state.user)
  const openId = useSearchParams().get('open')
  const opened = all?.find((one) => one.id === openId) ?? null
  const pageOf = (one: NotificationResponse) => user && messagePage({ kind: one.kind, order: one.referenceId, piece: one.pieceId, isWelcome: /^(Welcome to |.*স্বাগতম$)/.test(one.title) }, user)
  const goesTo = opened && pageOf(opened)
  /** The app has no pages of the office, but the browser of the phone opens them. */
  const hasMoreOnTheWebsite = isApp && user?.rights?.includes('SEE_ALL_ORDERS')

  const load = useCallback(async () => {
    try {
      setAll(await apiFetch<NotificationResponse[]>(`/notifications?language=${language}`))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The messages could not be loaded.')
    }
  }, [language])
  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 30)

  /** One message, or all of them. */
  const mark = useCallback(async (id?: string) => {
    await markRead(id)
    setAll((now) => now && now.map((one) => (!id || one.id === id ? { ...one, read: true } : one)))
  }, [])

  const openedId = opened?.id
  useEffect(() => {
    if (!openedId) return
    mark(openedId).catch(() => {})
    // Not a step back: from there "Back" leads to where the person came from
    if (goesTo) router.replace(goesTo)
    else document.getElementById(openedId)?.scrollIntoView({ block: 'center' })
  }, [openedId, goesTo, mark, router])

  if (!all) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton />
  if (goesTo) return <TableSkeleton />
  const unread = all.filter((one) => !one.read)
  const shown = onlyNew ? unread : all

  return (
    <div className="max-w-3xl">
      {unread.length ? (
        <div className="mb-5 flex flex-wrap gap-3">
          <button type="button" aria-pressed={onlyNew} onClick={() => setOnlyNew(!onlyNew)} className={plainButton}>
            Unread only ({unread.length})
          </button>
          <button type="button" disabled={busy} onClick={() => void run(() => mark())} className={plainButton}>
            <CheckCheck className="h-5 w-5" aria-hidden />
            Mark all as read
          </button>
        </div>
      ) : null}
      {shown.length ? (
        <ul className="card lines px-5">
          {shown.map((one) => {
            const page = pageOf(one)
            return (
              <li key={one.id} id={one.id} className={cn('relative -mx-5 flex items-start gap-3 px-5 py-4', one === opened && 'bg-warn-soft')}>
                <span className={cn('mt-2 h-2.5 w-2.5 flex-none rounded-full', one.read ? 'bg-line' : 'bg-ironman-red')} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className={one.read ? undefined : 'font-bold'} translate="no">
                    {page ? (
                      // The whole row can be tapped
                      <Link href={page} translate="no" onClick={() => void mark(one.id).catch(() => {})} className="after:absolute after:inset-0">
                        {one.title}
                      </Link>
                    ) : (
                      one.title
                    )}
                  </p>
                  <p className="mt-0.5 whitespace-pre-line text-sm text-muted" translate="no">
                    {one.body}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3">
                    <p className="text-xs text-muted">
                      <span>{about[one.type] ?? 'Message'}</span>, <span>{momentText(one.createdAt)}</span>
                    </p>
                    {hasMoreOnTheWebsite && !page && one.link && one.kind !== 'news' ? (
                      <a href={one.link} target="_blank" rel="noreferrer" className="btn-text -my-2">
                        <ExternalLink className="h-4 w-4" aria-hidden />
                        Open on the website
                      </a>
                    ) : null}
                    {one.read ? null : (
                      <button type="button" disabled={busy} onClick={() => void run(() => mark(one.id))} className="btn-text relative -my-2">
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
                {page ? <ChevronRight className="h-5 w-5 flex-none self-center text-muted" aria-hidden /> : null}
              </li>
            )
          })}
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
