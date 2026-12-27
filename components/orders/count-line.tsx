import { momentText } from '@/lib/days'
import type { OrderResponse, OrderStatus } from '@/types'

/** So long the office can still correct the number. */
const beforeWork: OrderStatus[] = ['picked_up', 'in_shop', 'sorted']

/** Both names behind the count at the door. */
export function CountLine({ order, forOffice = false }: { order: OrderResponse; forOffice?: boolean }) {
  const { count } = order
  if (!count) return null
  const agreed =
    count.agreedHow === 'slip'
      ? `${count.agreedName} said yes on slip ${count.slipNumber}.`
      : count.agreedHow === 'phone'
        ? `${count.agreedName} said yes on the phone of the delivery man.`
        : `${count.agreedName} said yes in a call.`
  return (
    <p className="note-good mt-2 text-sm">
      <span>{`Counted at the door by ${count.countedBy}, ${momentText(count.at)}.`}</span> <span>{agreed}</span>{' '}
      <span>{order.bagCount && order.bagCount > 1 ? `Bag ${order.bagNumber} (${order.bagCount} bags).` : `Bag ${order.bagNumber}.`}</span>
      {!forOffice && beforeWork.includes(order.status) ? <span className="mt-1 block">Is this number wrong? Please call the shop before the work starts. Until then we can still correct it with you.</span> : null}
      {forOffice && order.shopCount ? <span className="block">{`Opened and counted again by ${order.shopCount.countedBy}, ${momentText(order.shopCount.at)}.`}</span> : null}
    </p>
  )
}
