import Link from 'next/link'
import { SameDayMark } from '@/components/orders/same-day'
import { OrderBadge } from '@/components/ui/status-badge'
import { orderPage } from '@/lib/menu'
import { nextVisit, pieces } from '@/lib/orders'
import { isForSameDay } from '@/lib/same-day'
import { formatBdt } from '@/lib/utils'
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
            href={forOffice ? `/admin/orders/${order.id}` : orderPage(order.id)}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-5 py-4 hover:bg-page md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.6fr)_14rem_6rem]"
          >
            <span>
              <span className="block font-bold">{order.orderNumber}</span>
              {withCustomer ? <span className="block text-sm text-muted">{order.customer.fullName}</span> : null}
            </span>
            <span className="self-start text-right font-bold md:order-last md:self-center">{formatBdt(order.totalAmount)}</span>
            <span className="col-span-2 flex flex-wrap gap-2 md:order-2 md:col-span-1 md:justify-end">
              {isForSameDay(order) ? <SameDayMark /> : null}
              <OrderBadge order={order} />
            </span>
            <span className="col-span-2 text-sm text-muted md:order-1 md:col-span-1">
              {pieces(order.pieces)}
              {nextVisit(order) ? <span className="block">{nextVisit(order)}</span> : null}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
