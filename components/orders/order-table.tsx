import Link from 'next/link'
import { StatusBadge } from '@/components/ui/status-badge'
import { pieceCount, pieces, visitText } from '@/lib/orders'
import { formatBdt } from '@/lib/utils'
import type { OrderResponse } from '@/types'

type OrderTableProps = {
  orders: OrderResponse[]
  baseHref?: string
  /** The office wants to know whose order it is. */
  withCustomer?: boolean
}

/** What happens next at the door. */
function nextVisit(order: OrderResponse) {
  if (['delivered', 'closed', 'cancelled'].includes(order.status)) return null
  return order.pickup.state === 'done' ? `Return ${visitText(order.delivery)}` : `Pickup ${visitText(order.pickup)}`
}

/** A line for each order. The whole line opens it. */
export function OrderTable({ orders, baseHref = '/customer/orders', withCustomer = false }: OrderTableProps) {
  return (
    <ul className="divide-y divide-ironman-navy-100 overflow-hidden rounded-lg border border-ironman-navy-100 bg-white shadow-soft">
      {orders.map((order) => (
        <li key={order.id}>
          <Link
            href={`${baseHref}/${order.id}`}
            className="focus-ring grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-ironman-navy-50 md:grid-cols-[1.3fr_1.6fr_auto_7rem]"
          >
            <span>
              <span className="block font-semibold text-ironman-navy">{order.orderNumber}</span>
              {withCustomer ? <span className="block text-sm text-gray-600">{order.customer.fullName}</span> : null}
            </span>
            <span className="text-right font-bold text-ironman-navy md:order-last">{formatBdt(order.totalAmount)}</span>
            <span className="text-sm text-gray-600">
              {pieces(pieceCount(order))}
              {nextVisit(order) ? <span className="block">{nextVisit(order)}</span> : null}
            </span>
            <span className="text-right">
              <StatusBadge status={order.status} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
