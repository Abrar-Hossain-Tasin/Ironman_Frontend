import { momentText } from '@/lib/days'
import type { OrderResponse } from '@/types'

/** Both names behind the count at the door. */
export function CountLine({ order, forOffice = false }: { order: OrderResponse; forOffice?: boolean }) {
  const { count } = order
  if (!count) return null
  return (
    <p className="mt-2 rounded-lg bg-green-50 px-3 py-2 text-sm text-gray-700">
      Counted at the door by {count.countedBy}, {momentText(count.at)}. {count.agreedName} said yes
      {count.agreedHow === 'slip' ? ` on slip ${count.slipNumber}` : count.agreedHow === 'phone' ? ' on the phone of the delivery man' : ' in a call'}. Bag {order.bagNumber}
      {order.bagCount && order.bagCount > 1 ? ` (${order.bagCount} bags)` : ''}.
      {forOffice && order.shopCount ? ` Opened and counted again by ${order.shopCount.countedBy}, ${momentText(order.shopCount.at)}.` : ''}
    </p>
  )
}
