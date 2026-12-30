import { dayInside, dayText, deadlineText, timeText } from '@/lib/days'
import type { BkashKind, Finish, OrderResponse, OrderStatus, PartKind, PartStep, PieceNote, StopKind, StopResponse, StopState } from '@/types'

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
export function orderState(order: Pick<OrderResponse, 'status' | 'stopped' | 'pickup' | 'delivery'>) {
  // The same word as on the card of the visit below
  const visit = order.status === 'on_the_way_to_pickup' ? order.pickup : order.status === 'out_for_delivery' ? order.delivery : null
  if (visit?.state === 'arrived') return stopStates.arrived
  if (order.status === 'out_for_delivery' && isMissed(order.delivery)) return backToShop
  return goesBack(order) ? goingBack : orderStatuses[order.status]
}
export const orderLabel = (order: Pick<OrderResponse, 'status' | 'stopped' | 'pickup' | 'delivery'>) => orderState(order).label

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

/** The same person at the same place. One ring is enough for all orders there. */
export function isSameDoor(one: Pick<StopResponse, 'place'>, other: Pick<StopResponse, 'place'>) {
  const [here, there] = [one.place, other.place]
  return Boolean(here && there && here.contactPhone === there.contactPhone && here.areaId === there.areaId && here.addressLine1 === there.addressLine1 && here.addressLine2 === there.addressLine2)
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

/** The shop has asked about a stain or a colour, and the customer has not answered yet. */
export const isAsked = (note: PieceNote) => Boolean(note.question && !note.question.answer)

/** Until when the first of the open questions has to be answered. */
export function answerText(order: OrderResponse) {
  const [first] = order.pieceNotes.flatMap((note) => (note.question && !note.question.answer ? [note.question.dueAt] : [])).sort()
  return first && isActive(order) ? `We need your answer by ${deadlineText(first)}` : null
}

const isActive = (order: OrderResponse) => activeStatuses.includes(order.status)

/** What waits for the customer comes first, then whatever happens next at the door. */
export function byUrgency(one: OrderResponse, other: OrderResponse) {
  const rank = (order: OrderResponse) => {
    const visit = order.pickup.state === 'done' ? order.delivery : order.pickup
    return `${answerText(order) || needsNewTime(order) ? 0 : 1} ${visit.day} ${visit.startsAt}`
  }
  return rank(one).localeCompare(rank(other))
}

/** The clothes are here and not all finished, so the rest of the work can still be stopped. */
export const inWork: OrderStatus[] = ['picked_up', 'in_shop', 'sorted', 'cleaning', 'ironing', 'final_check']

/** Until the work begins. Whether it really is possible, and why not, the shop says when somebody asks. */
export const canChangeClothes = (order: Pick<OrderResponse, 'status' | 'stopped'>) => !order.stopped && !['out_for_delivery', 'delivered', 'closed', 'cancelled', 'ready', 'delivery_planned'].includes(order.status)

/** The words in the bKash app. */
export const bkashKinds: Record<BkashKind, string> = { send_money: 'Send Money', payment: 'Payment' }

/** The transaction number in the message of bKash. */
export const bkashNumber = /^(?=.*\d)[A-Za-z0-9]{10}$/

/** Nobody wants these back with a fold in them. A saree is folded, as in every shop. The customer can still choose otherwise. */
export const usualFinish = (cloth: string): Finish => (/suit|coat|blazer|sherwani|jacket|lehenga|gown/i.test(cloth) ? 'hanger' : 'fold')

export function pieces(count: number) {
  return `${count} ${count === 1 ? 'piece' : 'pieces'}`
}

/** While somebody is on the way to the customer or at the door, the office sees where. */
export function isOnTheRoad(order: OrderResponse) {
  return [order.pickup, order.delivery].some((stop) => stop.state === 'on_the_way' || stop.state === 'arrived')
}

/** The customer sees him only until he has arrived: then he is at the door. */
export function isOnTheWay(order: OrderResponse) {
  return [order.pickup, order.delivery].some((stop) => stop.state === 'on_the_way')
}

export const missingText = (count: number) => (count === 1 ? '1 item is missing. We are looking for it.' : `${count} items are missing. We are looking for them.`)
