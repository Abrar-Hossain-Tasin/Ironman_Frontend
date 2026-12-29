import Link from 'next/link'
import { OrderTrack } from '@/components/orders/order-track'
import { SameDayMark } from '@/components/orders/same-day'
import { orderPage } from '@/lib/menu'
import { answerText, missingText, needsNewTime, nextVisit, orderLabel } from '@/lib/orders'
import { isForSameDay } from '@/lib/same-day'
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
      <span className="mb-2 mt-1 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xl font-bold">{orderLabel(order)}</span>
        {isForSameDay(order) ? <SameDayMark /> : null}
      </span>
      <OrderTrack status={order.status} />
      <span className="mt-2 block text-sm text-muted">{nextVisit(order)}</span>
      {order.missingPieces?.length ? <span className="mt-1 block font-bold text-bad">{missingText(order.missingPieces.length)}</span> : null}
      {answerText(order) ? <span className="mt-1 block font-bold text-bad">{answerText(order)}</span> : null}
      {needsNewTime(order) ? <span className="mt-1 block font-bold text-bad">Please choose a new time</span> : null}
    </Link>
  )
}
