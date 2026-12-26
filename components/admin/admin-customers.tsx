'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Field, inputStyle } from '@/components/ui/form'
import { Pager } from '@/components/ui/pager'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { dayOf, dayText } from '@/lib/days'
import { formatBdt, localPhone } from '@/lib/utils'
import type { CustomerListResponse } from '@/types'

export function AdminCustomers() {
  const [words, setWords] = useState('')
  const [place, setPlace] = useState({ words: '', page: 0 })
  const [found, setFound] = useState<CustomerListResponse | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Other words begin at the first page again
  const page = place.words === words ? place.page : 0

  useEffect(() => {
    let old = false
    setBusy(true)
    const wanted = new URLSearchParams({ page: String(page), size: '25' })
    if (words.trim()) wanted.set('q', words.trim())
    // While somebody types, only the last word is asked for
    const timer = window.setTimeout(() => {
      apiFetch<CustomerListResponse>(`/admin/customers?${wanted.toString()}`)
        .then((next) => {
          if (old) return
          setFound(next)
          setError(null)
        })
        .catch((err) => !old && setError(err instanceof Error ? err.message : 'The customers could not be loaded.'))
        .finally(() => !old && setBusy(false))
    }, 200)
    return () => {
      old = true
      window.clearTimeout(timer)
    }
  }, [words, page])

  return (
    <>
      <div className="mb-5 max-w-xl">
        <Field label="Name, email or phone number">
          <input type="search" className={inputStyle} value={words} onChange={(event) => setWords(event.target.value)} />
        </Field>
      </div>
      {error ? <p className="note-bad mb-4 font-bold">{error}</p> : null}
      {!found ? (
        error ? null : <TableSkeleton rows={8} />
      ) : !found.content.length ? (
        <p className="card p-6 font-bold">{words.trim() ? 'No customers match your search.' : 'No customers yet.'}</p>
      ) : (
        <>
          <ul className="card lines overflow-hidden">
            {found.content.map((person) => (
              <li key={person.id}>
                <Link href={`/admin/customers/${person.id}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-4 hover:bg-white/40 md:grid-cols-[1.4fr_1fr_1fr_auto]">
                  <span className="min-w-0">
                    <span className="block truncate font-bold" translate="no">
                      {person.fullName}
                    </span>
                    <span className="block truncate text-sm text-muted" translate="no">
                      {[localPhone(person.phone), person.email].filter(Boolean).join(', ')}
                    </span>
                  </span>
                  <span className="text-right font-bold md:order-last">{formatBdt(person.totalSpent)}</span>
                  <span className="text-sm text-muted">
                    {person.orderCount === 1 ? '1 order' : `${person.orderCount} orders`}
                    {person.lastOrderAt ? <span className="block">Last on {dayText(dayOf(person.lastOrderAt), false)}</span> : null}
                  </span>
                  <span className="flex flex-wrap justify-end gap-2 md:justify-start">
                    {person.openIssues ? <Badge label={person.openIssues === 1 ? '1 open report' : `${person.openIssues} open reports`} tone="red" /> : null}
                    {person.active ? null : <Badge label="Switched off" tone="gray" />}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Pager page={page} totalPages={found.totalPages} busy={busy} onPage={(next) => setPlace({ words, page: next })}>
            {found.totalElements === 1 ? '1 customer' : `${found.totalElements} customers`}
          </Pager>
        </>
      )}
    </>
  )
}
