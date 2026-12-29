'use client'

import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { useFollowStore } from '@/lib/follow'

const EVERY_SECONDS = 10
const AGAIN_AFTER_SECONDS = 2

export type Sharing = 'off' | 'on' | 'blocked'

/** @param customersSee what the owner has decided. The shop sees him in any case */
export const sharingText = (sharing: 'on' | 'blocked', customersSee: boolean) =>
  sharing === 'on'
    ? customersSee
      ? 'The customer can see your location on the map while this page is open.'
      : 'The shop can see your location while this page is open.'
    : customersSee
      ? 'This phone is not sharing its location, so the customer cannot see the map.'
      : 'This phone is not sharing its location, so the shop cannot see where you are.'

/** Only the app can open them. */
export const openLocationSettings: (() => void) | null = null

/**
 * The customer sees on the map where the delivery man is, but only while he is on the way to them. A browser stops as soon
 * as the screen is off or another page is open; the app goes on, see use-share-location.app.ts.
 *
 * @param orderId the one that he is on the way to. Null: nobody. Undefined: this page does not know it yet
 * @param isKnown the shop has got his tap
 */
export function useShareLocation(orderId: string | null | undefined, isKnown: boolean): Sharing {
  const [state, setState] = useState<Sharing>('off')

  useEffect(() => {
    if (!orderId || !isKnown) return
    if (!('geolocation' in navigator)) {
      setState('blocked')
      return
    }
    let place: GeolocationCoordinates | null = null
    let nextAt = 0

    function send() {
      if (!place || Date.now() < nextAt) return
      nextAt = Date.now() + EVERY_SECONDS * 1000
      const { latitude, longitude, accuracy } = place
      apiFetch('/delivery/location', { method: 'POST', body: { latitude, longitude, accuracy, orderId } }).then(
        () => setState('on'),
        // No internet
        () => {
          nextAt = Date.now() + AGAIN_AFTER_SECONDS * 1000
        }
      )
    }

    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        place = coords
        send()
      },
      (error) => {
        // A phone that lies still also runs out of time. That is no reason to warn him
        if (error.code === error.TIMEOUT && (place || useFollowStore.getState().sharing === 'on')) return
        setState('blocked')
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
    )
    // A phone that lies still reports no new place, but the customer waits for one
    const timer = window.setInterval(send, 1000)
    return () => {
      navigator.geolocation.clearWatch(watch)
      window.clearInterval(timer)
      setState('off')
    }
  }, [orderId, isKnown])

  return state
}
