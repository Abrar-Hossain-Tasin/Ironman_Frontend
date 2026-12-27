'use client'

import { useEffect, useRef } from 'react'

/** Loads again every few seconds, and at once when the person or the internet comes back. A hidden page stays quiet. */
export function useRefresh(load: () => unknown, seconds: number, active = true) {
  const latest = useRef(load)

  useEffect(() => {
    latest.current = load
  })

  useEffect(() => {
    if (!active) return
    const refresh = () => {
      if (document.visibilityState === 'visible') void latest.current()
    }
    const timer = window.setInterval(refresh, seconds * 1000)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('online', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('online', refresh)
    }
  }, [active, seconds])
}
