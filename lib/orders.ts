import { dayInside, dayText, timeText } from '@/lib/days'
import type { BkashKind, OrderResponse, OrderStatus, PartKind, PartStep, StopKind, StopResponse, StopState } from '@/types'

/** The colours that a badge can have. */
export type Tone = 'gray' | 'navy' | 'blue' | 'cyan' | 'purple' | 'orange' | 'yellow' | 'green' | 'red'

/** The steps of an order in their order, with the words that everybody reads. */
export const orderStatuses: Record<OrderStatus, { label: string; tone: Tone }> = {
  booked: { label: 'Booked', tone: 'gray' },
  pickup_planned: { label: 'Pickup scheduled', tone: 'navy' },
  on_the_way_to_pickup: { label: 'On the way for pickup', tone: 'blue' },
  picked_up: { label: 'Picked up', tone: 'blue' },
  in_shop: { label: 'In the shop', tone: 'cyan' },
  sorted: { label: 'Sorted', tone: 'cyan' },
  cleaning: { label: 'Cleaning', tone: 'purple' },
  ironing: { label: 'Ironing', tone: 'orange' },
  final_check: { label: 'Final check', tone: 'orange' },
  ready: { label: 'Ready', tone: 'green' },
  delivery_planned: { label: 'Return scheduled', tone: 'green' },
  out_for_delivery: { label: 'Out for delivery', tone: 'yellow' },
  delivered: { label: 'Delivered', tone: 'green' },
  closed: { label: 'Closed', tone: 'green' },
  cancelled: { label: 'Cancelled', tone: 'red' }
}

export const allStatuses = Object.keys(orderStatuses) as OrderStatus[]
/** Something still has to happen. */
export const activeStatuses = allStatuses.filter((status) => !['delivered', 'closed', 'cancelled'].includes(status))

/** The customer has cancelled after the pickup and said yes to the cost. The clothes only have to go home. */
export const goesBack = (order: Pick<OrderResponse, 'status' | 'stopped'>) => Boolean(order.stopped?.agreedAt) && activeStatuses.includes(order.status)
export const goingBack: { label: string; tone: Tone } = { label: 'Cancelled, goes back', tone: 'red' }
/** Nobody took the parcel. It is on its way to the shop, not to the customer. */
export const backToShop: { label: string; tone: Tone } = { label: 'Goes back to the shop', tone: 'red' }
/** The word for the whole order, and its colour. */
export function orderState(order: Pick<OrderResponse, 'status' | 'stopped' | 'delivery'>) {
  if (order.status === 'out_for_delivery' && isMissed(order.delivery)) return backToShop
  return goesBack(order) ? goingBack : orderStatuses[order.status]
}
export const orderLabel = (order: Pick<OrderResponse, 'status' | 'stopped' | 'delivery'>) => orderState(order).label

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
/** What the delivery man does there. */
export const doorVerbs: Record<StopKind, string> = { pickup: 'Collect', delivery: 'Bring back' }

export const stopStates: Record<StopState, { label: string; tone: Tone }> = {
  open: { label: 'Unassigned', tone: 'red' },
  planned: { label: 'Scheduled', tone: 'navy' },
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

/** "Return tomorrow, 2 pm – 4 pm" */
export function visitInside(stop: Pick<StopResponse, 'day' | 'startsAt' | 'endsAt'>) {
  return `${dayInside(stop.day)}, ${timeText(stop)}`
}

/** What happens next at the door. */
export function nextVisit(order: OrderResponse) {
  if (['delivered', 'closed', 'cancelled'].includes(order.status)) return null
  return order.pickup.state === 'done' ? `Return ${visitInside(order.delivery)}` : `Pickup ${visitInside(order.pickup)}`
}

/** Somebody still has to go there. */
export function isOpenVisit(stop: Pick<StopResponse, 'state'>) {
  return ['open', 'planned', 'on_the_way', 'arrived'].includes(stop.state)
}

/** Somebody was there, and it did not work out. */
export function isMissed(stop: Pick<StopResponse, 'state'>) {
  return stop.state === 'nobody_home' || stop.state === 'not_paid'
}

/** Nothing goes on before the customer has chosen when somebody comes again. */
export function needsNewTime(order: OrderResponse) {
  return order.status !== 'cancelled' && (order.restNeedsTime || [order.pickup, order.delivery].some(isMissed))
}

/** The clothes are here and not all finished, so the rest of the work can still be stopped. */
export const inWork: OrderStatus[] = ['picked_up', 'in_shop', 'sorted', 'cleaning', 'ironing', 'final_check']

/** The words in the bKash app. */
export const bkashKinds: Record<BkashKind, string> = { send_money: 'Send Money', payment: 'Payment' }

/** The transaction number in the message of bKash. */
export const bkashNumber = /^(?=.*\d)[A-Za-z0-9]{10}$/

export function pieces(count: number) {
  return `${count} ${count === 1 ? 'piece' : 'pieces'}`
}

/** While somebody is on the way to the customer, the map shows where. */
export function isOnTheRoad(order: OrderResponse) {
  return [order.pickup, order.delivery].some((stop) => stop.state === 'on_the_way' || stop.state === 'arrived')
}

export const missingText = (count: number) => (count === 1 ? '1 item is missing. We are looking for it.' : `${count} items are missing. We are looking for them.`)
