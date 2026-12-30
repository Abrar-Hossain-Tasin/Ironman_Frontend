import type { CartLine } from '@/components/orders/booking-pieces'
import type { VisitTime } from '@/components/orders/visit-picker'
import type { PaymentMethod } from '@/types'

/** A booking that has been begun. A reload, or a phone that rings, must not throw it away. */
export type BookingDraft = {
  userId: string
  lines: CartLine[]
  pickupAddressId: string
  /** Empty: the same as the pickup. */
  returnAddressId: string
  pickup: VisitTime | null
  back: VisitTime | null
  /** Back on the day of the pickup, for a higher price. */
  sameDay: boolean
  paymentMethod: PaymentMethod
  specialInstructions: string
  couponCode: string | null
  /** So a booking whose answer got lost is not booked twice. */
  bookingKey: string
}

const KEY = 'ironman-booking'

/** Nothing, if it is somebody else's. Several people can use one phone. */
export function readDraft(userId: string): Partial<BookingDraft> {
  try {
    const draft = JSON.parse(window.localStorage.getItem(KEY) ?? '{}') as Partial<BookingDraft>
    return draft.userId === userId ? draft : {}
  } catch {
    return {}
  }
}

export function keepDraft(draft: BookingDraft) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(draft))
  } catch {
    // No room, or a private window. Then the booking lives as long as the page.
  }
}

/** For the page of the order, which opens right after the booking and says that it worked. */
let booked = ''
export const noteBooked = (orderId: string) => void (booked = orderId)
export const isJustBooked = (orderId: string) => booked === orderId

export function dropDraft() {
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    // It was never saved
  }
}
