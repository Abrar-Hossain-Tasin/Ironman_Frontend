'use client'

import { useEffect } from 'react'

export function PwaRegister() {
  useEffect(() => {
    if (!('serviceWorker' in navigator) || process.env.NODE_ENV !== 'production') return
    const start = () => {
      navigator.serviceWorker.register('/sw.js').catch((error) => {
        console.warn('Service worker registration failed', error)
      })
    }
    // Mostly the page has finished loading before React comes to this line, and "load" does not come a second time
    if (document.readyState === 'complete') return start()
    window.addEventListener('load', start)
    return () => window.removeEventListener('load', start)
  }, [])

  return null
}
