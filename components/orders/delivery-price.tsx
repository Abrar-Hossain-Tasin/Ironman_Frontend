import { formatBdt } from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { ServiceCategory, ShopNumbersResponse } from '@/types'

/** When the clothes come back. A visitor asks this before the first tap. */
export function BackAfter({ services, className }: { services: Pick<ServiceCategory, 'id' | 'name' | 'serviceDays'>[]; className?: string }) {
  if (!services.length) return null
  const [first, ...others] = services
  if (others.every((one) => one.serviceDays === first.serviceDays)) return <p className={className}>{backText(first.serviceDays)}</p>
  return (
    <ul className={cn('flex flex-wrap gap-x-6', className)}>
      {services.map((one) => (
        <li key={one.id}>
          <span>{one.name}</span>: <span>{backText(one.serviceDays)}</span>
        </li>
      ))}
    </ul>
  )
}

const backText = (days: number) => (days === 0 ? 'Back on the same day at the earliest' : days === 1 ? 'Back the next day at the earliest' : `Back ${days} days after the pickup at the earliest`)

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
