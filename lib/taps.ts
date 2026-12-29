import type { DoorStop, MyDayResponse, StopState } from '@/types'

/**
 * What a delivery man taps is kept on the phone until the backend has it. This file only calculates, see tap-list.ts for
 * the sending. A list from before is shown as it will be when all taps have arrived.
 */
export type TapAction = 'on-my-way' | 'one-step-back' | 'arrived' | 'count' | 'handover' | 'nobody-home' | 'not-paid'

export type SavedTap = {
  id: string
  /** Who has tapped. After another sign-in on the same phone it waits for him. */
  userId: string
  stopId: string
  action: TapAction
  body: Record<string, unknown>
  doneAt: string
  /** The phone has told him that it is saved, so it cannot be refused at the door any more. */
  late: boolean
  /**
   * Sent: the backend has it, but the list on this phone is still from before.
   * Refused: it did not fit any more. The reason stands beside it.
   */
  state: 'waiting' | 'sent' | 'refused'
  reason: string | null
  /** The office has it on its list too. */
  isKept: boolean
  /** The rule of the database that was in the way. With some of them he can help himself. */
  rule?: string | null
  /** For the page with everything that waits. */
  label: string
}

const mayFollow: Record<TapAction, StopState[]> = {
  'on-my-way': ['planned'],
  'one-step-back': ['on_the_way', 'arrived'],
  arrived: ['planned', 'on_the_way'],
  count: ['planned', 'on_the_way', 'arrived'],
  handover: ['planned', 'on_the_way', 'arrived'],
  'nobody-home': ['arrived'],
  'not-paid': ['planned', 'on_the_way', 'arrived']
}

const numberIn = (body: SavedTap['body'], field: string) => Number(body[field] ?? 0)

/** The visit after this tap. A visit that is already further stays as it is, because the backend knows more. */
export function afterTap(door: DoorStop, tap: Pick<SavedTap, 'action' | 'body' | 'doneAt'>): DoorStop {
  const { stop } = door
  if (!mayFollow[tap.action].includes(stop.state)) return door
  const finished = (state: StopState): DoorStop => ({ ...door, canBegin: false, stop: { ...stop, state, finishedAt: tap.doneAt } })
  switch (tap.action) {
    case 'on-my-way':
      return { ...door, stop: { ...stop, state: 'on_the_way', onTheWayAt: tap.doneAt } }
    case 'one-step-back': {
      const wasOnTheWay = stop.state === 'arrived' && stop.onTheWayAt !== null
      return { ...door, stop: { ...stop, state: wasOnTheWay ? 'on_the_way' : 'planned', onTheWayAt: wasOnTheWay ? stop.onTheWayAt : null, arrivedAt: null } }
    }
    case 'arrived':
      return { ...door, stop: { ...stop, state: 'arrived', arrivedAt: tap.doneAt } }
    case 'nobody-home':
      return finished('nobody_home')
    case 'not-paid':
      return finished('not_paid')
    case 'handover': {
      const taken = numberIn(tap.body, 'cash') + numberIn(tap.body, 'bkash')
      return { ...finished('done'), paid: door.paid + taken, due: Math.max(0, door.due - taken) }
    }
    case 'count': {
      const lines = (tap.body.lines ?? []) as { itemId: string; quantity: number }[]
      const more = (tap.body.more ?? []) as { quantity: number }[]
      const total = numberIn(tap.body, 'total')
      return {
        ...finished('done'),
        bagNumber: String(tap.body.bagNumber ?? ''),
        pieces: [...lines, ...more].reduce((sum, line) => sum + line.quantity, 0),
        lines: door.lines.map((line) => ({ ...line, counted: lines.find((one) => one.itemId === line.itemId)?.quantity ?? line.counted })),
        total,
        due: Math.max(0, total - door.paid)
      }
    }
  }
}

/** The day as it is with everything that was tapped on this phone. */
export function withTaps(day: MyDayResponse, taps: SavedTap[]): MyDayResponse {
  return taps
    .filter((tap) => tap.state !== 'refused')
    .reduce((list, tap) => {
      const before = list.stops.find((door) => door.stop.id === tap.stopId)
      if (!before) return list
      const after = afterTap(before, tap)
      if (after === before) return list
      // He is on the way to one customer only
      const others = (door: DoorStop): DoorStop => (tap.action === 'on-my-way' && door.stop.state === 'on_the_way' ? { ...door, stop: { ...door.stop, state: 'planned' } } : door)
      const next = { ...list, stops: list.stops.map((door) => (door === before ? after : others(door))) }
      const { orderId, orderNumber } = before
      if (tap.action === 'count') {
        const bag = { orderId, orderNumber, bagNumber: after.bagNumber ?? '', bagCount: numberIn(tap.body, 'bagCount') || 1, pieces: after.pieces }
        next.bags = [...list.bags.filter((one) => one.orderId !== orderId), bag]
      }
      if (tap.action === 'not-paid' || (tap.action === 'nobody-home' && before.stop.kind === 'delivery')) {
        next.back = [...list.back.filter((one) => one.orderId !== orderId), { orderId, orderNumber, pieces: before.pieces }]
      }
      return next
    }, day)
}

/** The bag numbers that he carries for the other orders, also those counted without internet. The shop takes a number only once. */
export function bagsInHand(day: MyDayResponse, orderId: string) {
  return day.bags.filter((bag) => bag.orderId !== orderId && bag.bagNumber).map((bag) => bag.bagNumber.toUpperCase())
}

/** What the answer to a tap means. */
export type Answer = { kind: 'done' } | { kind: 'refused'; reason: string; isKept: boolean; rule?: string } | { kind: 'no-internet' }

/**
 * @param status the number of the answer, or null if there was none
 * @returns 'no-internet' also if the server is broken, busy, or wants a new sign-in: the tap is sent again later
 */
export function answerOf(status: number | null, reason: string, isKept: boolean, rule: string | null = null): Answer {
  if (status === null || status >= 500 || [401, 408, 425, 426, 429].includes(status)) return { kind: 'no-internet' }
  return status < 400 ? { kind: 'done' } : { kind: 'refused', reason, isKept, ...(rule ? { rule } : {}) }
}

/**
 * The list after an answer. Without internet everything that waits becomes late.
 *
 * @param sent the tap as it was sent. If it became late meanwhile, it goes out once more, so that the office keeps it
 */
export function afterAnswer(taps: SavedTap[], sent: SavedTap, answer: Answer): SavedTap[] {
  if (answer.kind === 'no-internet') return taps.map((tap) => (tap.state === 'waiting' ? { ...tap, late: true } : tap))
  return taps.flatMap((tap) => {
    if (tap.id !== sent.id) return [tap]
    if (answer.kind === 'done') return [{ ...tap, state: 'sent' as const }]
    // He still stands at the door, reads why, and does it again in the right way
    if (!tap.late) return []
    if (!sent.late) return [tap]
    // Nothing has changed hands yet, so there is nothing to talk about. His list shows what is right
    if (['on-my-way', 'arrived', 'one-step-back'].includes(tap.action)) return []
    return [{ ...tap, state: 'refused' as const, reason: answer.reason, isKept: answer.isKept, ...(answer.rule ? { rule: answer.rule } : {}) }]
  })
}

/** The bag is in his hands, so he can write another number on it. */
export const needsOtherBagNumber = (tap: SavedTap) => tap.state === 'refused' && tap.action === 'count' && tap.rule === 'bag_number_in_use'

/** A refused tap that he has put right. It goes out as a new one, with the time of the first. */
export function putRight(tap: SavedTap, id: string, typed: Record<string, unknown>): SavedTap {
  return { ...tap, id, body: { ...tap.body, ...typed }, state: 'waiting', late: true, reason: null, isKept: false, rule: null }
}
