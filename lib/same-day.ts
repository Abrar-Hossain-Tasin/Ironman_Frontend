// Which days and times fit when the clothes shall come back on the day of the pickup. The backend has the same rule in
// com.ironman.service.SameDay, and it decides. Here nobody shall choose what it would refuse.
import type { DayResponse, OrderResponse, StopResponse } from '@/types'

/** So many hours after the pickup the slowest work is done. Null: one of the services never comes back on the same day. */
export function hoursOf(services: { sameDayHours: number | null }[]) {
  const hours = services.map((service) => service.sameDayHours ?? 0)
  return hours.length && hours.every(Boolean) ? Math.max(...hours) : null
}

const minutes = (time: string) => {
  const [hour, minute] = time.split(':').map(Number)
  return hour * 60 + minute
}

/** The same day with only the times that are late enough for the return. Also the ones that are full, so that people see it. */
export function returnsOn(day: DayResponse, pickupEndsAt: string, hours: number): DayResponse {
  return { ...day, windows: day.windows.filter((window) => minutes(window.startsAt) >= minutes(pickupEndsAt) + hours * 60) }
}

/** The days with only the pickups after which the clothes can come back on that day. A day without one is closed for it. */
export function pickupsFor(days: DayResponse[], pieces: number, hours: number, today: string): DayResponse[] {
  return days.map((day) => {
    if (!day.open || day.sameDayLeft < pieces) return { ...day, windows: [] }
    const windows = day.windows.filter((window) => returnsOn(day, window.endsAt, hours).windows.some((back) => back.left > 0))
    return windows.length || day.day !== today ? { ...day, windows } : { ...day, windows, open: false, note: 'Too late today' }
  })
}

/** An order takes room on its own day. While it is moved, that room is free again. */
export function withoutOrder(days: DayResponse[], order: { pieces: number; promisedDay: string }, visits: Pick<StopResponse, 'day' | 'windowId'>[]): DayResponse[] {
  return days.map((day) => {
    const own = day.day === order.promisedDay ? order.pieces : 0
    const windows = day.windows.map((window) => ({ ...window, left: window.left + visits.filter((visit) => visit.day === day.day && visit.windowId === window.id).length }))
    return { ...day, piecesLeft: day.piecesLeft + own, sameDayLeft: day.sameDayLeft + own, windows }
  })
}

/** What the order costs when it becomes a normal one before the pickup. The credit pays less then, but never more than there is to pay. PriceRule.less of the backend. */
export function normalTotal({ totalAmount, creditAmount, sameDay }: Pick<OrderResponse, 'totalAmount' | 'creditAmount' | 'sameDay'>) {
  const cost = totalAmount + creditAmount - (sameDay?.charge ?? 0)
  return cost - Math.min(creditAmount, cost)
}

/** The clothes shall still come back on the day of the pickup. */
export const isForSameDay = (order: Pick<OrderResponse, 'sameDay'>) => Boolean(order.sameDay && !order.sameDay.result)
