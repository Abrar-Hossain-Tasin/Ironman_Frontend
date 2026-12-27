'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { OrderCard } from '@/components/orders/order-card'
import { OrderTable } from '@/components/orders/order-table'
import { HeroDrawing } from '@/components/public/drawings'
import { mainButton, plainButton } from '@/components/ui/form'
import { MetricCard } from '@/components/ui/metric-card'
import { SavedNote } from '@/components/ui/saved-note'
import { DashboardSkeleton } from '@/components/ui/skeleton'
import { activeStatuses } from '@/lib/orders'
import { LoadError } from '@/components/ui/load-error'
import { useOrderSearch } from '@/lib/use-order-search'

/** Orders that are not finished get a card of their own, so many at most. */
const MOST_CARDS = 3

/** @param banner Below the way to book, only in the app */
export function CustomerDashboard({ banner = null }: { banner?: ReactNode }) {
  const recent = useOrderSearch({}, 10, true)
  const active = useOrderSearch({ status: activeStatuses }, 1)
  const back = useOrderSearch({ status: ['delivered', 'closed'] }, 1)

  if (!recent.found) return recent.error ? <LoadError text={recent.error} onRetry={recent.reload} /> : <DashboardSkeleton />

  const orders = recent.found.content
  const cards = orders.filter((order) => activeStatuses.includes(order.status)).slice(0, MOST_CARDS)
  const [first, ...more] = cards
  const others = orders.filter((order) => !cards.includes(order))
  const last = orders.find((order) => order.status !== 'cancelled')
  const book = (
    <Link href="/customer/orders/new" className={`${mainButton} min-h-14 text-base`}>
      Book a pickup
    </Link>
  )

  if (!orders.length) {
    return (
      <div className="mx-auto max-w-lg space-y-6">
        <section className="card grid justify-items-center p-8 text-center">
          <HeroDrawing drawing="iron" className="w-40" />
          <h2 className="mt-6 text-xl font-bold">You have no orders yet.</h2>
          <p className="mb-6 mt-2 text-muted">Choose a convenient time. We collect your clothes at your door and return them clean.</p>
          {book}
        </section>
        {banner}
      </div>
    )
  }

  return (
    <>
      <SavedNote savedAt={recent.savedAt} />
      {/* On a phone the way to book comes after the first order, and not after all of them. The last row takes the rest of the height beside it */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_auto_1fr] lg:items-start lg:gap-x-6">
        {first ? <OrderCard order={first} /> : null}
        <div className="space-y-5 lg:col-start-2 lg:row-span-3 lg:row-start-1">
          <div className="grid gap-4">
            {book}
            {last ? (
              <Link href={`/customer/orders/new?reorder=${last.id}`} className={`${plainButton} min-h-14 text-base`}>
                Repeat last order
              </Link>
            ) : null}
          </div>
          {banner}
          <div className="grid grid-cols-2 gap-4">
            <MetricCard label="Active orders" value={String(active.found?.totalElements ?? '–')} icon="PackageCheck" />
            <MetricCard label="Delivered" value={String(back.found?.totalElements ?? '–')} icon="CircleCheck" />
          </div>
        </div>
        {more.length ? (
          <div className="space-y-5 lg:col-start-1">
            {more.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        ) : null}
        {others.length ? (
          <section className="lg:col-start-1">
            <h2 className="heading mb-3">{cards.length ? 'Other orders' : 'Previous orders'}</h2>
            <OrderTable orders={others} />
          </section>
        ) : null}
      </div>
    </>
  )
}
