'use client'

import { useSearchParams } from 'next/navigation'
import { Download } from 'lucide-react'
import { OrderTable } from '@/components/orders/order-table'
import { DateInput } from '@/components/ui/date-input'
import { Field, inputStyle, plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { Pager } from '@/components/ui/pager'
import { TableSkeleton } from '@/components/ui/skeleton'
import { today, shopTime } from '@/lib/days'
import { activeStatuses, allStatuses, orderLabel, orderStatuses } from '@/lib/orders'
import { saveFile } from '@/lib/phone'
import { useAction } from '@/lib/use-action'
import { useKeptFilter } from '@/lib/use-kept-filter'
import { orderSearch, useOrderSearch, type OrderFilter } from '@/lib/use-order-search'
import type { OrderResponse, OrderStatus } from '@/types'

/** What fits into one answer of the backend. */
const LARGEST_PAGE = 100
const nothing = { words: '', status: '' as OrderStatus | 'active' | '', from: '', to: '', page: '' }

function cell(value: string | number | null | undefined) {
  let text = value == null ? '' : String(value)
  // A spreadsheet would run a name that begins like a formula
  if (/^[=+\-@\t]/.test(text) && typeof value === 'string') text = `'${text}`
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function asCsv(orders: OrderResponse[]) {
  const lines = orders.map((order) =>
    [
      order.orderNumber,
      order.customer.fullName,
      order.customer.phone?.replace(/^\+88/, ''),
      orderLabel(order),
      order.pickup.day,
      order.delivery.day,
      order.paymentMethod,
      order.servicesTotal,
      order.deliveryCharge,
      order.sameDay?.charge ?? 0,
      order.extraTripCharge,
      order.discountAmount,
      order.creditAmount,
      order.totalAmount,
      shopTime(order.createdAt).replace('T', ' ')
    ].map(cell).join(',')
  )
  const head = 'order,customer,phone,status,pickup day,return day,pays with,work,delivery charge,extra for the same day,extra trip,discount,credit used,total,booked at'
  // The mark at the beginning tells a spreadsheet that Bangla names are in it
  return new Blob([`\uFEFF${head}\n${lines.join('\n')}`], { type: 'text/csv;charset=utf-8' })
}

export function AdminOrders() {
  // The numbers of the dashboard and of the reports lead here
  const asked = useSearchParams()
  const [{ page: firstPage, ...filter }, change] = useKeptFilter(nothing, {
    status: ['active', ...allStatuses].find((status) => status === asked.get('status')) as typeof nothing.status | undefined ?? '',
    from: /^\d{4}-\d\d-\d\d$/.exec(asked.get('from') ?? '')?.[0] ?? ''
  })
  const setFilter = (next: typeof filter) => change({ ...next, page: '' })
  const { words, from, to } = filter
  const wanted: OrderFilter = { words, from, to, status: filter.status === 'active' ? activeStatuses : filter.status ? [filter.status] : [] }
  const { found, busy, error, reload, page, setPage } = useOrderSearch(wanted, 25, false, Number(firstPage) || 0)
  const { busy: exporting, run } = useAction()

  function exportAll() {
    void run(async () => {
      const orders: OrderResponse[] = []
      for (let next = 0, pages = 1; next < pages; next++) {
        const answer = await orderSearch(wanted, next, LARGEST_PAGE)
        orders.push(...answer.content)
        pages = answer.totalPages
      }
      await saveFile(asCsv(orders), `ironman-orders-${today()}.csv`)
    })
  }

  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(9rem,100%),1fr))] gap-3 md:grid-cols-[2fr_1fr_auto_auto] md:gap-x-4">
        <Field label="Search" className="col-span-full md:col-auto">
          <input type="search" className={inputStyle} placeholder="Order, name or phone" value={filter.words} onChange={(event) => setFilter({ ...filter, words: event.target.value })} />
        </Field>
        <Field label="Status" className="col-span-full md:col-auto">
          <select className={inputStyle} value={filter.status} onChange={(event) => setFilter({ ...filter, status: event.target.value as typeof filter.status })}>
            <option value="">All</option>
            <option value="active">Not finished yet</option>
            {allStatuses.map((status) => (
              <option key={status} value={status}>
                {orderStatuses[status].label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Booked from">
          <DateInput className="mt-1.5" value={filter.from} max={filter.to || undefined} onChange={(event) => setFilter({ ...filter, from: event.target.value })} />
        </Field>
        <Field label="Booked until">
          <DateInput className="mt-1.5" value={filter.to} min={filter.from || undefined} onChange={(event) => setFilter({ ...filter, to: event.target.value })} />
        </Field>
      </div>

      <div className="mb-5 mt-4 flex flex-wrap items-center gap-3">
        {Object.values(filter).some(Boolean) ? (
          <button type="button" onClick={() => setFilter(nothing)} className={plainButton}>
            Show all
          </button>
        ) : null}
        <button type="button" onClick={exportAll} disabled={exporting || !found?.totalElements} className={plainButton}>
          <Download className="h-5 w-5" aria-hidden /> {exporting ? 'Loading…' : 'Download as CSV'}
        </button>
      </div>

      {from && to && from > to ? <p className="note-warn mb-4 font-bold">The first day is after the last day, so no order can be found.</p> : null}
      {error ? <LoadError text={error} onRetry={reload} className="mb-4" /> : null}
      {!found ? (
        <TableSkeleton rows={8} />
      ) : found.content.length === 0 ? (
        <p className="card p-6 font-bold">No matching orders found.</p>
      ) : (
        <>
          <OrderTable orders={found.content} withCustomer />
          <Pager page={page} totalPages={found.totalPages} busy={busy} onPage={(next) => (setPage(next), change({ ...filter, page: String(next || '') }))}>
            {found.totalElements === 1 ? '1 order' : `${found.totalElements} orders`}
          </Pager>
        </>
      )}
    </>
  )
}
