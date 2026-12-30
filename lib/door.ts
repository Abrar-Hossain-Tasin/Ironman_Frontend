'use client'

import { useState } from 'react'
import { toast } from '@/lib/toast'
import { useAuthStore } from '@/lib/auth-store'
import { billOf, couponDiscount, servicesTotal, type PriceLine } from '@/lib/price-rule'
import { tapNow } from '@/lib/tap-list'
import type { TapAction } from '@/lib/taps'
import { useAction } from '@/lib/use-action'
import { newId } from '@/lib/utils'
import type { DoorStop } from '@/types'

/**
 * What a delivery man does at a door. It is first saved on the phone and then sent. Without internet he goes on all the same,
 * and it is sent later with the time of the tap. However often it is sent, it counts once.
 */
export function useDoorAction(door: DoorStop, onDone: () => void) {
  const { busy, run } = useAction()
  const userId = useAuthStore((state) => state.user?.id)

  /** @param withPlace also saves where the phone is. The button is grey from the first tap on, also while the phone looks for it */
  function send(action: TapAction, typed: Record<string, unknown> = {}, done?: string, withPlace = false, onRefused?: (why: string) => void) {
    return run(async () => {
      if (!userId) throw new Error('Please sign in again.')
      const { stop } = door
      const doneAt = new Date().toISOString()
      const body = withPlace ? { ...typed, ...(await whereAmI()) } : typed
      const label = [stop.place?.contactName, stop.place?.addressLine1, door.orderNumber].filter(Boolean).join(', ')
      const tap = { id: newId(), userId, stopId: stop.id, action, body, doneAt, late: false, state: 'waiting' as const, reason: null, isKept: false, label }
      const isSent = await tapNow(tap)
      // The bar above says how much waits. The message comes only when a visit is finished
      if (!isSent && done) toast.warning('Saved on this phone. It is sent as soon as there is internet.', { id: 'saved-on-phone' })
      else if (done) toast.success(done)
      onDone()
    }, undefined, onRefused)
  }

  return { busy, send }
}

/** Where the phone is. Empty after a few seconds, because no customer waits for that. */
function whereAmI() {
  return new Promise<{ latitude: number | null; longitude: number | null }>((resolve) => {
    const unknown = () => resolve({ latitude: null, longitude: null })
    if (!('geolocation' in navigator)) return unknown()
    window.setTimeout(unknown, 5000)
    navigator.geolocation.getCurrentPosition(({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }), unknown, {
      enableHighAccuracy: true,
      maximumAge: 60000,
      timeout: 4500
    })
  })
}

/** Under this name the calls of a visit stay on the phone. */
export const callsOf = (stopId: string) => `ironman-calls-${stopId}`

/** Stays on the phone. A cheap phone throws the page away while somebody makes a call. */
export function useSaved<T>(key: string, first: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      return (JSON.parse(localStorage.getItem(key) ?? 'null') as T | null) ?? first
    } catch {
      return first
    }
  })

  /** Null forgets it. */
  function save(next: T | null) {
    setValue(next ?? first)
    try {
      if (next === null) localStorage.removeItem(key)
      else localStorage.setItem(key, JSON.stringify(next))
    } catch {
      // Without storage it works as long as the page is open
    }
  }

  return [value, save] as const
}

/** What the customer pays for so many pieces. With the same work as booked, the discount stays as it was. */
export function doorBill({ numbers }: DoorStop, lines: PriceLine[]) {
  const work = servicesTotal(lines)
  const discount = work === numbers.services ? numbers.discount : numbers.coupon ? couponDiscount(work, numbers.coupon) : 0
  return billOf(work, numbers, numbers.extraTrips, discount, numbers.credit)
}
