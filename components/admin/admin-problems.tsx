'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { forWhoDecides, problemKinds } from '@/lib/claims'
import { useRight } from '@/lib/auth-store'
import { agoText, isOver } from '@/lib/days'
import { officeOrderPage } from '@/lib/menu'
import { stopNames, visitText } from '@/lib/orders'
import { useRefresh } from '@/lib/use-refresh'
import { formatBdt, localPhone, personName } from '@/lib/utils'
import type { Problem } from '@/types/claims'

const order = Object.keys(problemKinds)

/**
 * Everything that needs somebody today. A problem disappears by itself when its reason is gone, so nobody ticks anything off.
 *
 * @param below under something else on the same page, with a title of its own
 */
export function AdminProblems({ below = false }: { below?: boolean }) {
  const [problems, setProblems] = useState<Problem[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setProblems(await apiFetch<Problem[]>('/admin/problems'))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The problems could not be loaded.')
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 30, true)
  const decides = useRight('DECIDE')
  const isLoaded = problems !== null
  // The list comes after the page, so the browser has not found the place that a link names
  useEffect(() => {
    if (!isLoaded || !window.location.hash) return
    const place = document.getElementById(decodeURIComponent(window.location.hash.slice(1)))
    place?.scrollIntoView({ block: 'start' })
    place?.focus({ preventScroll: true })
  }, [isLoaded])

  if (!problems) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={6} />
  if (problems.length === 0)
    return (
      <>
        {below ? <h2 className="heading">Problems: 0</h2> : null}
        <p className="card p-5 text-lg font-bold">There are no open problems.</p>
      </>
    )

  const kinds = [...new Set(problems.map((one) => one.kind))].sort((one, other) => place(one) - place(other))
  return (
    <div className="space-y-5">
      {below ? <h2 className="heading">Problems: {problems.length}</h2> : null}
      {error ? <LoadError text={error} onRetry={load} /> : null}
      {kinds.map((kind) => {
        const rows = problems.filter((one) => one.kind === kind)
        const words: (typeof problemKinds)[string] = (decides ? forWhoDecides[kind] : null) ?? problemKinds[kind] ?? { title: kind.replaceAll('_', ' '), todo: 'View the order', href: (id: string | null) => officeOrderPage(id ?? '') }
        return (
          <section key={kind} id={kind} tabIndex={-1} className="card scroll-mt-5 p-5 sm:p-6" aria-label={words.title}>
            <h2 className="heading">
              {words.title}: {rows.length}
            </h2>
            <p className="text-sm text-muted">{words.todo}</p>
            <ul className="lines mt-2">
              {rows.map((one, index) => (
                <li key={index} className="gap-x-4 py-3 sm:flex sm:items-baseline sm:justify-between">
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    {one.orderNumber ? (
                      <PageLink href={words.href(one.orderId)}>{one.orderNumber}</PageLink>
                    ) : null}
                    {one.amount ? (
                      <PageLink href={words.href(one.orderId)}>{one.amount > 0 ? `Missing cash ${formatBdt(one.amount)}` : `Too much cash ${formatBdt(-one.amount)}`}</PageLink>
                    ) : null}
                    {one.piece ? <span>{one.orderNumber ? ', ' : ''}{one.piece}</span> : null}
                    {one.visit ? <span className={isOver(one.visit) ? 'block text-sm font-bold text-bad' : 'block text-sm font-bold'}>{`${stopNames[one.visit.kind]}: ${visitText(one.visit)}`}{isOver(one.visit) ? <span>. The time is over</span> : null}</span> : null}
                    {one.customer ? (
                      <span className="block text-sm">
                        {personName(one.customer)}
                        {one.phone ? (
                          <>
                            ,{' '}
                            <a href={`tel:${one.phone}`} className="link">
                              {localPhone(one.phone)}
                            </a>
                          </>
                        ) : null}
                      </span>
                    ) : null}
                  </div>
                  <div className="text-sm sm:max-w-[45%] sm:flex-none sm:text-right">
                    {words.oneDoesIt ? null : <span className="block font-bold text-ironman-navy">{words.who ? words.who(one) : one.isCustomer ? 'Call the customer' : (one.person ?? 'Nobody yet')}</span>}
                    <span>{agoText(one.since)}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

function PageLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="link">
      {children}
    </Link>
  )
}

function place(kind: string) {
  return order.includes(kind) ? order.indexOf(kind) : order.length
}
