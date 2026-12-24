import { dayText, timeText } from '@/lib/days'
import type { OrderResponse, OrderStatus, PartKind, PartStep, StopKind, StopResponse, StopState } from '@/types'

/** The colours that a badge can have. */
export type Tone = 'gray' | 'navy' | 'blue' | 'cyan' | 'purple' | 'orange' | 'yellow' | 'green' | 'red'

/** The steps of an order in their order, with the words that everybody reads. */
export const orderStatuses: Record<OrderStatus, { label: string; tone: Tone }> = {
  booked: { label: 'Booked', tone: 'gray' },
  pickup_planned: { label: 'Pickup planned', tone: 'navy' },
  on_the_way_to_pickup: { label: 'On the way to collect', tone: 'blue' },
  picked_up: { label: 'Picked up', tone: 'blue' },
  in_shop: { label: 'In the shop', tone: 'cyan' },
  sorted: { label: 'Sorted', tone: 'cyan' },
  cleaning: { label: 'Cleaning', tone: 'purple' },
  ironing: { label: 'Ironing', tone: 'orange' },
  final_check: { label: 'Final check', tone: 'orange' },
  ready: { label: 'Ready', tone: 'green' },
  delivery_planned: { label: 'Return planned', tone: 'green' },
  out_for_delivery: { label: 'On the way back', tone: 'yellow' },
  delivered: { label: 'Delivered', tone: 'green' },
  closed: { label: 'Closed', tone: 'green' },
  cancelled: { label: 'Cancelled', tone: 'red' }
}

export const allStatuses = Object.keys(orderStatuses) as OrderStatus[]
/** Something still has to happen. */
export const activeStatuses = allStatuses.filter((status) => !['delivered', 'closed', 'cancelled'].includes(status))

export const partSteps: Record<PartStep, { label: string; tone: Tone }> = {
  waiting: { label: 'Bag not opened yet', tone: 'gray' },
  sorted: orderStatuses.sorted,
  cleaning: orderStatuses.cleaning,
  ironing: orderStatuses.ironing,
  final_check: orderStatuses.final_check,
  ready: orderStatuses.ready
}

export const partNames: Record<PartKind, string> = { laundry: 'Wash and iron', dry_cleaning: 'Dry cleaning' }

export const stopNames: Record<StopKind, string> = { pickup: 'Pickup', delivery: 'Return' }

export const stopStates: Record<StopState, { label: string; tone: Tone }> = {
  open: { label: 'Nobody has it', tone: 'red' },
  planned: { label: 'Planned', tone: 'navy' },
  on_the_way: { label: 'On the way', tone: 'blue' },
  arrived: { label: 'At the door', tone: 'yellow' },
  done: { label: 'Done', tone: 'green' },
  nobody_home: { label: 'Nobody home', tone: 'red' },
  not_paid: { label: 'Not paid', tone: 'red' },
  cancelled: { label: 'Cancelled', tone: 'gray' }
}

/** "Tomorrow, 2 pm – 4 pm" */
export function visitText(stop: Pick<StopResponse, 'day' | 'startsAt' | 'endsAt'>) {
  return `${dayText(stop.day)}, ${timeText(stop)}`
}

export function pieceCount(order: Pick<OrderResponse, 'items'>) {
  return order.items.reduce((sum, item) => sum + item.quantity, 0)
}

export function pieces(count: number) {
  return `${count} ${count === 1 ? 'piece' : 'pieces'}`
}

/** While somebody is on the way to the customer, the map shows where. */
export function isOnTheRoad(order: OrderResponse) {
  return [order.pickup, order.delivery].some((stop) => stop.state === 'on_the_way' || stop.state === 'arrived')
}
