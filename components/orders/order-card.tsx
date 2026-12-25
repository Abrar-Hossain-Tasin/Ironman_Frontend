import Link from 'next/link'
import { OrderTrack } from '@/components/orders/order-track'
import { orderPage } from '@/lib/menu'
import { needsNewTime, nextVisit, orderStatuses } from '@/lib/orders'
import { formatBdt } from '@/lib/utils'
import type { OrderResponse } from '@/types'

/** An order that is not finished, with how far it is. */
export function OrderCard({ order }: { order: OrderResponse }) {
  return (
    <Link href={orderPage(order.id)} className="card block p-5">
      <span className="flex justify-between gap-3 text-sm font-bold">
        <span>{order.orderNumber}</span>
        <span>{formatBdt(order.totalAmount)}</span>
      </span>
      <span className="mb-2 mt-1 block text-xl font-bold">{orderStatuses[order.status].label}</span>
      <OrderTrack status={order.status} />
      <span className="mt-2 block text-sm text-muted">{nextVisit(order)}</span>
      {needsNewTime(order) ? <span className="mt-1 block font-bold text-ironman-red-dark">Please choose a new time</span> : null}
    </Link>
  )
}
