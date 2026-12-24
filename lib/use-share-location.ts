'use client'

import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'

const EVERY_SECONDS = 10

/** The customer sees on the map where the delivery man is, but only while he is on the way to them. */
export function useShareLocation(orderId: string | null) {
  const [state, setState] = useState<'off' | 'on' | 'blocked'>('off')

  useEffect(() => {
    if (!orderId) return
    if (!('geolocation' in navigator)) {
      setState('blocked')
      return
    }
    let sentAt = 0
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (Date.now() - sentAt < EVERY_SECONDS * 1000) return
        sentAt = Date.now()
        const { latitude, longitude, accuracy } = coords
        apiFetch('/delivery/location', { method: 'POST', body: { latitude, longitude, accuracy, orderId } }).then(
          () => setState('on'),
          // The next place comes in a few seconds
          () => {}
        )
      },
      () => setState('blocked'),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
    )
    return () => {
      navigator.geolocation.clearWatch(watch)
      setState('off')
    }
  }, [orderId])

  return state
}
