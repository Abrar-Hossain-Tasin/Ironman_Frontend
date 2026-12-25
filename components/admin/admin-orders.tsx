'use client'

import { useState } from 'react'
import { Download } from 'lucide-react'
import { OrderTable } from '@/components/orders/order-table'
import { Field, inputStyle, plainButton } from '@/components/ui/form'
import { Pager } from '@/components/ui/pager'
import { TableSkeleton } from '@/components/ui/skeleton'
import { today } from '@/lib/days'
import { activeStatuses, allStatuses, orderStatuses } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { orderSearch, useOrderSearch, type OrderFilter } from '@/lib/use-order-search'
import type { OrderResponse, OrderStatus } from '@/types'

/** What fits into one answer of the backend. */
const LARGEST_PAGE = 100
const nothing = { words: '', status: '' as OrderStatus | 'active' | '', from: '', to: '' }

function cell(value: string | number | null | undefined) {
  let text = value == null ? '' : String(value)
  // A spreadsheet would run a name that begins like a formula
  if (/^[=+\-@\t]/.test(text) && typeof value === 'string') text = `'${text}`
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function download(orders: OrderResponse[]) {
  const lines = orders.map((order) =>
    [
      order.orderNumber,
      order.customer.fullName,
      order.customer.phone?.replace(/^\+88/, ''),
      orderStatuses[order.status].label,
      order.pickup.day,
      order.delivery.day,
      order.paymentMethod,
      order.servicesTotal,
      order.deliveryCharge,
      order.discountAmount,
      order.totalAmount,
      order.createdAt
    ].map(cell).join(',')
  )
  const head = 'order,customer,phone,status,pickup day,return day,pays with,work,delivery charge,discount,total,booked at'
  // The mark at the beginning tells a spreadsheet that Bangla names are in it
  const url = URL.createObjectURL(new Blob([`\uFEFF${head}\n${lines.join('\n')}`], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `ironman-orders-${today()}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

export function AdminOrders() {
  const [filter, setFilter] = useState(nothing)
  const wanted: OrderFilter = { ...filter, status: filter.status === 'active' ? activeStatuses : filter.status ? [filter.status] : [] }
  const { found, busy, error, page, setPage } = useOrderSearch(wanted, 25)
  const { busy: exporting, run } = useAction()

  function exportAll() {
    void run(async () => {
      const orders: OrderResponse[] = []
      for (let next = 0, pages = 1; next < pages; next++) {
        const answer = await orderSearch(wanted, next, LARGEST_PAGE)
        orders.push(...answer.content)
        pages = answer.totalPages
      }
      download(orders)
    })
  }

  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-3 md:grid-cols-[2fr_1fr_auto_auto] md:gap-x-4">
        <Field label="Search" className="col-span-full md:col-auto">
          <input type="search" className={inputStyle} placeholder="Order number, name or phone number" value={filter.words} onChange={(event) => setFilter({ ...filter, words: event.target.value })} />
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
          <input type="date" className={inputStyle} value={filter.from} max={filter.to || undefined} onChange={(event) => setFilter({ ...filter, from: event.target.value })} />
        </Field>
        <Field label="Booked until">
          <input type="date" className={inputStyle} value={filter.to} min={filter.from || undefined} onChange={(event) => setFilter({ ...filter, to: event.target.value })} />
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

      {error ? <p className="note-bad mb-4 font-bold">{error}</p> : null}
      {!found ? (
        <TableSkeleton rows={8} />
      ) : found.content.length === 0 ? (
        <p className="card p-6 font-bold">There is no order like this.</p>
      ) : (
        <>
          <OrderTable orders={found.content} withCustomer />
          <Pager page={page} totalPages={found.totalPages} busy={busy} onPage={setPage}>
            {found.totalElements === 1 ? '1 order' : `${found.totalElements} orders`}
          </Pager>
        </>
      )}
    </>
  )
}
