'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Field, inputStyle } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { Pager } from '@/components/ui/pager'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { dayOf, dayText } from '@/lib/days'
import { customerPage } from '@/lib/menu'
import { useKeptFilter } from '@/lib/use-kept-filter'
import { formatBdt, latinDigits, localPhone } from '@/lib/utils'
import type { CustomerListResponse } from '@/types'

const nothing = { words: '', page: '' }

export function AdminCustomers() {
  const [filter, change] = useKeptFilter(nothing)
  const { words } = filter
  const [found, setFound] = useState<CustomerListResponse | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [asked, setAsked] = useState(0)
  const reload = () => setAsked((times) => times + 1)
  const page = Number(filter.page) || 0

  useEffect(() => {
    let old = false
    setBusy(true)
    const wanted = new URLSearchParams({ page: String(page), size: '25' })
    if (words.trim()) wanted.set('q', latinDigits(words.trim()))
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
  }, [words, page, asked])

  return (
    <>
      <div className="mb-5 max-w-xl">
        <Field label="Name, email or phone number">
          <input type="search" className={inputStyle} value={words} onChange={(event) => change({ words: event.target.value, page: '' })} />
        </Field>
      </div>
      {error ? <LoadError text={error} onRetry={reload} className="mb-4" /> : null}
      {!found ? (
        error ? null : <TableSkeleton rows={8} />
      ) : !found.content.length ? (
        <p className="card p-6 font-bold">{words.trim() ? 'No customers match your search.' : 'No customers yet.'}</p>
      ) : (
        <>
          <ul className="card lines overflow-hidden">
            {found.content.map((person) => (
              <li key={person.id}>
                <Link href={customerPage(person.id)} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-4 hover:bg-page md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_8rem]">
                  <span className="min-w-0">
                    <span className="typed block font-bold" translate="no">
                      {person.fullName}
                    </span>
                    <span className="typed block text-sm text-muted" translate="no">
                      {/* A number in two pieces is typed wrong */}
                      {person.phone ? <span className="whitespace-nowrap">{localPhone(person.phone)}</span> : null}
                      {person.phone && person.email ? ', ' : null}
                      {person.email}
                    </span>
                  </span>
                  {/* Without its name the sum reads like a debt */}
                  <span className="text-right md:order-last">
                    <span className="block text-sm text-muted">All orders</span>
                    <span className="block font-bold">{formatBdt(person.totalSpent)}</span>
                  </span>
                  <span className="text-sm text-muted">
                    {person.orderCount === 1 ? '1 order' : `${person.orderCount} orders`}
                    {person.lastOrderAt ? <span className="block">Last on {dayText(dayOf(person.lastOrderAt), false)}</span> : null}
                  </span>
                  <span className="flex flex-wrap gap-2 max-md:col-span-2 max-md:empty:hidden">
                    {person.openIssues ? <Badge label={person.openIssues === 1 ? '1 open report' : `${person.openIssues} open reports`} tone="red" /> : null}
                    {person.active ? null : <Badge label="Switched off" tone="gray" />}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Pager page={page} totalPages={found.totalPages} busy={busy} onPage={(next) => change({ words, page: String(next || '') })}>
            {found.totalElements === 1 ? '1 customer' : `${found.totalElements} customers`}
          </Pager>
        </>
      )}
    </>
  )
}
