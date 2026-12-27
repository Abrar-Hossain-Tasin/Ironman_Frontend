import { formatBdt } from '@/lib/utils'
import type { ShopNumbersResponse } from '@/types'

/** What pickup and return cost, and what it costs to get the clothes back on the same day. It stands beside the prices, so nobody finds it out at the last step. */
export function DeliveryPrice({ numbers, className }: { numbers: ShopNumbersResponse; className?: string }) {
  return (
    <p className={className}>
      {numbers.deliveryCharge > 0
        ? `Pickup and return cost ${formatBdt(numbers.deliveryCharge)} in total. They are free for orders with ${formatBdt(numbers.freeDeliveryFrom)} or more of work.`
        : 'Pickup and return are free.'}
      {numbers.sameDay ? (
        <span className="block">
          {numbers.sameDay.type === 'percent'
            ? `Do you need your clothes back on the same day? For many services that is possible for ${numbers.sameDay.value}% more.`
            : `Do you need your clothes back on the same day? For many services that is possible for ${formatBdt(numbers.sameDay.value)} more per order.`}
        </span>
      ) : null}
    </p>
  )
}
