'use client'

import { useEffect } from 'react'
import { apiFetch } from '@/lib/api'
import { LOOK_EVERY, useFollowStore, type FollowRule } from '@/lib/follow'

const EVERY = 30_000

/**
 * During the working hours the shop knows where a delivery man is, if the owner wants that. He has no switch for it. A browser
 * can only do it while a page is open; the app goes on in the pocket, see use-follow.app.ts.
 */
export function useFollow(userId: string) {
  const isNow = useFollowStore((state) => Boolean(state.rule?.key))

  useEffect(() => {
    let isOver = false
    const look = () => {
      if (document.visibilityState !== 'visible') return
      apiFetch<FollowRule>('/delivery/location/day-key', { method: 'POST' }).then(
        (rule) => isOver || useFollowStore.setState({ rule }),
        () => {} // no internet: as before
      )
    }
    look()
    const timer = window.setInterval(look, LOOK_EVERY)
    document.addEventListener('visibilitychange', look)
    return () => {
      isOver = true
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', look)
    }
  }, [userId])

  useEffect(() => {
    if (!isNow || !('geolocation' in navigator)) return
    let place: GeolocationCoordinates | null = null
    let nextAt = 0

    function send() {
      if (!place || Date.now() < nextAt) return
      nextAt = Date.now() + EVERY
      const { latitude, longitude, accuracy } = place
      apiFetch('/delivery/location', { method: 'POST', body: { latitude, longitude, accuracy } }).then(
        () => useFollowStore.setState({ active: true, sharing: 'on' }),
        () => {} // no internet, or the working hours are over
      )
    }
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        place = coords
        send()
      },
      (error) => {
        if (error.code !== error.PERMISSION_DENIED) return
        useFollowStore.setState({ sharing: 'blocked' })
        void apiFetch('/delivery/location/blocked', { method: 'POST', body: { reason: 'not_allowed' } }).catch(() => {})
      },
      { enableHighAccuracy: true, maximumAge: 20000, timeout: 30000 }
    )
    const timer = window.setInterval(send, 5000)
    return () => {
      navigator.geolocation.clearWatch(watch)
      window.clearInterval(timer)
      useFollowStore.setState({ active: false, sharing: 'off' })
    }
  }, [isNow, userId])
}
