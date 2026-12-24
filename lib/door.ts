'use client'

import { useRef, useState } from 'react'
import { ApiError, apiFetch } from '@/lib/api'
import { billOf, couponDiscount, servicesTotal, type PriceLine } from '@/lib/price-rule'
import { useAction } from '@/lib/use-action'
import type { DoorStop } from '@/types'

/** An id for one tap. crypto.randomUUID is missing on pages without https, for example on a phone in the shop's network. */
function newId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/**
 * Sends what a delivery man does. When the internet breaks off, nobody knows if the backend has it. So the next
 * try sends the same tap with the same id and time, and it counts once. With another count or amount it is a new tap:
 * the backend then says that the visit is over, instead of keeping the old number without a word.
 */
export function useDoorAction(onDone: (door: DoorStop) => void) {
  const { busy, run } = useAction()
  const unanswered = useRef<{ what: string; id: string; doneAt: string } | null>(null)

  function send(path: string, body: Record<string, unknown> = {}, done?: string) {
    return run(async () => {
      // The place may differ a little at the second try
      const what = path + JSON.stringify({ ...body, latitude: null, longitude: null })
      if (unanswered.current?.what !== what) unanswered.current = { what, id: newId(), doneAt: new Date().toISOString() }
      const { id, doneAt } = unanswered.current
      try {
        const door = await apiFetch<DoorStop>(path, { method: 'POST', body: { ...body, tap: { id, doneAt, sentAt: new Date().toISOString() } } })
        unanswered.current = null
        onDone(door)
      } catch (err) {
        if (!(err instanceof ApiError)) throw new Error('No internet at the moment. Please tap again, it counts only once.')
        unanswered.current = null
        throw err
      }
    }, done)
  }

  return { busy, send }
}

/** Where the phone is. Empty after a few seconds, because no customer waits for that. */
export function whereAmI() {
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
