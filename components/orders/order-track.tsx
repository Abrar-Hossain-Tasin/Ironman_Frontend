import { Fragment } from 'react'
import { cn } from '@/lib/utils'
import type { OrderStatus } from '@/types'

const steps: OrderStatus[][] = [
  ['booked', 'pickup_planned', 'on_the_way_to_pickup'],
  ['picked_up', 'in_shop'],
  ['sorted', 'cleaning', 'ironing', 'final_check'],
  ['ready', 'delivery_planned', 'out_for_delivery'],
  ['delivered', 'closed']
]

/** The way of an order in five dots: booked, picked up, in work, ready, back. The words for it stand beside it. */
export function OrderTrack({ status }: { status: OrderStatus }) {
  const now = steps.findIndex((step) => step.includes(status))
  if (now < 0) return null
  return (
    <div className="flex h-7 items-center" aria-hidden>
      {steps.map((step, index) => (
        <Fragment key={step[0]}>
          {index ? <span className={cn('mx-1.5 h-1.5 flex-1 rounded-full bg-soft-line shadow-rail', index <= now && 'bg-ironman-red')} /> : null}
          <span className={cn('h-3.5 w-3.5 flex-none rounded-full bg-soft-line shadow-rail', index <= now && 'bg-ironman-red', index === now && 'h-5 w-5 ring-4 ring-ironman-red/20')} />
        </Fragment>
      ))}
    </div>
  )
}
