'use client'

import Link from 'next/link'
import { OrderTable } from '@/components/orders/order-table'
import { DateInput } from '@/components/ui/date-input'
import { Field, inputStyle, mainButton, plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { Pager } from '@/components/ui/pager'
import { TableSkeleton } from '@/components/ui/skeleton'
import { activeStatuses } from '@/lib/orders'
import { useKeptFilter } from '@/lib/use-kept-filter'
import { useOrderSearch } from '@/lib/use-order-search'
import type { OrderStatus } from '@/types'

/** What a customer wants to know. The steps inside the shop are for the staff. */
const states: Record<string, { label: string; status: OrderStatus[] }> = {
  active: { label: 'Not finished yet', status: activeStatuses },
  back: { label: 'Delivered', status: ['delivered', 'closed'] },
  cancelled: { label: 'Cancelled', status: ['cancelled'] }
}
const nothing = { status: '', from: '', to: '', page: '' }

export function CustomerOrders() {
  const [{ page: firstPage, ...filter }, change] = useKeptFilter(nothing)
  const setFilter = (next: typeof filter) => change({ ...next, page: '' })
  const { status, from, to } = filter
  const isFiltered = Boolean(status || from || to)
  const { found, busy, error, reload, page, setPage } = useOrderSearch({ from, to, status: states[status]?.status ?? [] }, 20, false, Number(firstPage) || 0)

  return (
    <>
      <div className="mb-6 grid grid-cols-[repeat(auto-fit,minmax(min(9rem,100%),1fr))] gap-3 md:grid-cols-4">
        <Field label="Status" className="col-span-full md:col-auto">
          <select value={filter.status} onChange={(event) => setFilter({ ...filter, status: event.target.value })} className={inputStyle}>
            <option value="">All</option>
            {Object.entries(states).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Booked from">
          <DateInput value={filter.from} max={filter.to || undefined} onChange={(event) => setFilter({ ...filter, from: event.target.value })} className="mt-1.5" />
        </Field>
        <Field label="Booked until">
          <DateInput value={filter.to} min={filter.from || undefined} onChange={(event) => setFilter({ ...filter, to: event.target.value })} className="mt-1.5" />
        </Field>
        {isFiltered ? (
          <button type="button" onClick={() => setFilter(nothing)} className={`${plainButton} col-span-full min-h-12 self-end md:col-auto`}>
            Show all
          </button>
        ) : null}
      </div>

      {from && to && from > to ? <p className="note-warn mb-4 font-bold">The first day is after the last day, so no order can be found.</p> : null}
      {error ? <LoadError text={error} onRetry={reload} className="mb-4" /> : null}
      {!found ? (
        error ? null : <TableSkeleton rows={8} />
      ) : found.content.length === 0 ? (
        <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
          <p className="font-bold">{isFiltered ? 'No matching orders found.' : 'You have no orders yet.'}</p>
          {isFiltered ? null : (
            <Link href="/customer/orders/new" className={mainButton}>
              Book a pickup
            </Link>
          )}
        </div>
      ) : (
        <>
          <OrderTable orders={found.content} />
          <Pager page={page} totalPages={found.totalPages} busy={busy} onPage={(next) => (setPage(next), change({ ...filter, page: String(next || '') }))}>
            {found.totalElements === 1 ? '1 order' : `${found.totalElements} orders`}
          </Pager>
        </>
      )}
    </>
  )
}
