'use client'

import Link from 'next/link'
import { OrderTable } from '@/components/orders/order-table'
import { mainButton, plainButton } from '@/components/ui/form'
import { MetricCard } from '@/components/ui/metric-card'
import { SavedNote } from '@/components/ui/saved-note'
import { TableSkeleton } from '@/components/ui/skeleton'
import { activeStatuses } from '@/lib/orders'
import { useOrderSearch } from '@/lib/use-order-search'

export function CustomerDashboard() {
  const recent = useOrderSearch({}, 10, true)
  const active = useOrderSearch({ status: activeStatuses }, 1)
  const back = useOrderSearch({ status: ['delivered', 'closed'] }, 1)
  const last = recent.found?.content.find((order) => order.status !== 'cancelled')
  const book = (
    <Link href="/customer/orders/new" className={`${mainButton} inline-flex items-center justify-center`}>
      Book a pickup
    </Link>
  )

  return (
    <>
      <SavedNote savedAt={recent.savedAt} />
      <div className="grid grid-cols-2 gap-4">
        <MetricCard label="On the way or with us" value={String(active.found?.totalElements ?? '–')} icon="PackageCheck" tone="red" />
        <MetricCard label="Delivered" value={String(back.found?.totalElements ?? '–')} icon="Check" tone="navy" />
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-ironman-navy">Last orders</h2>
        <div className="flex flex-wrap gap-2">
          {last ? (
            <Link href={`/customer/orders/new?reorder=${last.id}`} className={`${plainButton} inline-flex items-center justify-center`}>
              The same as last time
            </Link>
          ) : null}
          {book}
        </div>
      </div>
      <div className="mt-4">
        {recent.error ? <p className="font-semibold text-ironman-red">{recent.error}</p> : null}
        {!recent.found ? (
          <TableSkeleton rows={6} />
        ) : recent.found.content.length === 0 ? (
          <div className="rounded-lg border border-dashed border-ironman-navy-100 bg-white p-8 text-center shadow-soft">
            <p className="mb-4 font-semibold text-ironman-navy">You have no orders yet.</p>
            {book}
          </div>
        ) : (
          <OrderTable orders={recent.found.content} />
        )}
      </div>
    </>
  )
}
