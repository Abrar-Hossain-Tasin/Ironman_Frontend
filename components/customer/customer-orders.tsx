'use client'

import { useState } from 'react'
import { OrderTable } from '@/components/orders/order-table'
import { Field, inputStyle, plainButton } from '@/components/ui/form'
import { Pager } from '@/components/ui/pager'
import { TableSkeleton } from '@/components/ui/skeleton'
import { allStatuses, orderStatuses } from '@/lib/orders'
import { useOrderSearch } from '@/lib/use-order-search'
import type { OrderStatus } from '@/types'

const nothing = { status: '' as OrderStatus | '', from: '', to: '' }

export function CustomerOrders() {
  const [filter, setFilter] = useState(nothing)
  const { found, busy, error, page, setPage } = useOrderSearch({ ...filter, status: filter.status ? [filter.status] : [] }, 20)

  return (
    <>
      <div className="mb-6 grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-3 md:grid-cols-4">
        <Field label="Status" className="col-span-full md:col-auto">
          <select value={filter.status} onChange={(event) => setFilter({ ...filter, status: event.target.value as OrderStatus | '' })} className={inputStyle}>
            <option value="">All</option>
            {allStatuses.map((status) => (
              <option key={status} value={status}>
                {orderStatuses[status].label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Booked from">
          <input type="date" value={filter.from} max={filter.to || undefined} onChange={(event) => setFilter({ ...filter, from: event.target.value })} className={inputStyle} />
        </Field>
        <Field label="Booked until">
          <input type="date" value={filter.to} min={filter.from || undefined} onChange={(event) => setFilter({ ...filter, to: event.target.value })} className={inputStyle} />
        </Field>
        {filter.status || filter.from || filter.to ? (
          <button type="button" onClick={() => setFilter(nothing)} className={`${plainButton} col-span-full min-h-12 self-end md:col-auto`}>
            Show all
          </button>
        ) : null}
      </div>

      {error ? <p className="note-bad mb-4 font-bold">{error}</p> : null}
      {!found ? (
        error ? null : <TableSkeleton rows={8} />
      ) : found.content.length === 0 ? (
        <p className="card p-5 font-bold">There is no order like this.</p>
      ) : (
        <>
          <OrderTable orders={found.content} />
          <Pager page={page} totalPages={found.totalPages} busy={busy} onPage={setPage}>
            {found.totalElements === 1 ? '1 order' : `${found.totalElements} orders`}
          </Pager>
        </>
      )}
    </>
  )
}
