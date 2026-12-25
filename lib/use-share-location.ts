'use client'

import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'

const EVERY_SECONDS = 10
const AGAIN_AFTER_SECONDS = 2

/** The customer sees on the map where the delivery man is, but only while he is on the way to them. */
export function useShareLocation(orderId: string | null) {
  const [state, setState] = useState<'off' | 'on' | 'blocked'>('off')

  useEffect(() => {
    if (!orderId) return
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
      () => setState('blocked'),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
    )
    // A phone that lies still reports no new place, but the customer waits for one
    const timer = window.setInterval(send, 1000)
    return () => {
      navigator.geolocation.clearWatch(watch)
      window.clearInterval(timer)
      setState('off')
    }
  }, [orderId])

  return state
}
