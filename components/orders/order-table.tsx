import Link from 'next/link'
import { SameDayMark } from '@/components/orders/same-day'
import { OneLine } from '@/components/ui/one-line'
import { OrderBadge } from '@/components/ui/status-badge'
import { officeOrderPage, orderPage } from '@/lib/menu'
import { answerText, missingText, needsNewTime, nextVisit, pieces } from '@/lib/orders'
import { isForSameDay } from '@/lib/same-day'
import { formatBdt, personName } from '@/lib/utils'
import type { OrderResponse } from '@/types'

type OrderTableProps = {
  orders: OrderResponse[]
  /** The office opens its own page of an order. */
  forOffice?: boolean
  /** And wants to know whose order it is. */
  withCustomer?: boolean
}

/** A line for each order. The whole line opens it. */
export function OrderTable({ orders, withCustomer = false, forOffice = withCustomer }: OrderTableProps) {
  return (
    <ul className="card lines overflow-hidden">
      {orders.map((order) => (
        <li key={order.id}>
          <Link
            href={forOffice ? officeOrderPage(order.id) : orderPage(order.id)}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 hover:bg-page md:grid md:grid-cols-[minmax(10rem,1.3fr)_minmax(0,1.6fr)_minmax(0,14rem)_6rem]"
          >
            <span className="min-w-0 flex-1 basis-[min(9.5rem,100%)]">
              <span className="block font-bold">{order.orderNumber}</span>
              {withCustomer ? <span className="line-clamp-2 text-sm text-muted [overflow-wrap:anywhere]">{personName(order.customer.fullName)}</span> : null}
            </span>
            <span className="ml-auto self-start text-right font-bold md:order-last md:self-center">{formatBdt(order.totalAmount)}</span>
            <span className="flex basis-full flex-wrap gap-2 md:order-2 md:justify-end">
              {isForSameDay(order) ? <SameDayMark /> : null}
              <OrderBadge order={order} />
            </span>
            <span className="basis-full text-sm text-muted md:order-1">
              {pieces(order.pieces)}
              {order.missingPieces?.length ? <span className="block font-bold text-bad">{missingText(order.missingPieces.length)}</span> : null}
              {!forOffice && answerText(order) ? <span className="block font-bold text-bad">{answerText(order)}</span> : null}
              {!forOffice && needsNewTime(order) ? <span className="block font-bold text-bad">Please choose a new time</span> : null}
              {nextVisit(order) ? <span className="block"><OneLine text={nextVisit(order)!} /></span> : null}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
