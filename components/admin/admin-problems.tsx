'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { problemKinds } from '@/lib/claims'
import { agoText } from '@/lib/days'
import { useRefresh } from '@/lib/use-refresh'
import { localPhone } from '@/lib/utils'
import type { Problem } from '@/types/claims'

const order = Object.keys(problemKinds)

/** Everything that needs somebody today. A problem disappears by itself when its reason is gone, so nobody ticks anything off. */
export function AdminProblems() {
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

  if (!problems) return error ? <p className="font-semibold text-ironman-red">{error}</p> : <TableSkeleton rows={6} />
  if (problems.length === 0) return <p className="rounded-lg bg-white p-5 text-lg font-semibold text-ironman-navy shadow-soft">No problem now.</p>

  const kinds = [...new Set(problems.map((one) => one.kind))].sort((one, other) => place(one) - place(other))
  return (
    <div className="space-y-5">
      {error ? <p className="font-semibold text-ironman-red">{error}</p> : null}
      {kinds.map((kind) => {
        const rows = problems.filter((one) => one.kind === kind)
        const words: (typeof problemKinds)[string] = problemKinds[kind] ?? { title: kind.replaceAll('_', ' '), todo: 'Look at the order', href: (id: string | null) => `/admin/orders/${id ?? ''}` }
        return (
          <section key={kind} className="rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft" aria-label={words.title}>
            <h2 className="text-lg font-bold text-ironman-navy">
              {words.title}: {rows.length}
            </h2>
            <p className="text-sm text-gray-600">{words.todo}</p>
            <ul className="mt-2 divide-y divide-ironman-navy-100">
              {rows.map((one, index) => (
                <li key={index} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 text-gray-700">
                  <div>
                    {one.orderNumber ? (
                      <Link href={words.href(one.orderId)} className="font-bold text-ironman-red">
                        {one.orderNumber}
                      </Link>
                    ) : null}
                    {one.piece ? <span>{one.orderNumber ? ', ' : ''}{one.piece}</span> : null}
                    {one.customer ? (
                      <span className="block text-sm">
                        {one.customer}
                        {one.phone ? (
                          <>
                            ,{' '}
                            <a href={`tel:${one.phone}`} className="font-semibold text-ironman-red">
                              {localPhone(one.phone)}
                            </a>
                          </>
                        ) : null}
                      </span>
                    ) : null}
                  </div>
                  <div className="text-right text-sm">
                    <span className="block font-semibold text-ironman-navy">{words.who ? words.who(one) : one.isCustomer ? 'Call the customer' : (one.person ?? 'Nobody yet')}</span>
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

function place(kind: string) {
  return order.includes(kind) ? order.indexOf(kind) : order.length
}
