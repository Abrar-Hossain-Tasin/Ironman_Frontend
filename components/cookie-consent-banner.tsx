'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

const COOKIE_KEY = 'ironman-cookie-consent'

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    setVisible(window.localStorage.getItem(COOKIE_KEY) !== 'accepted')
  }, [])

  function accept() {
    window.localStorage.setItem(COOKIE_KEY, 'accepted')
    setVisible(false)
  }

  if (!visible) return null

  return (
    // At the end of the page and sticky, so it has room of its own and never hides the last button
    <section
      className="sticky bottom-0 z-30 border-t border-ironman-navy-100 bg-white px-4 py-3 shadow-luxury"
      aria-label="Cookie consent"
    >
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
        <p className="text-xs leading-5 text-gray-700 sm:text-sm">
          We use essential cookies for login, language choice, and order security. Optional analytics stay off unless configured.
          Read the <Link href="/legal/privacy" className="font-semibold text-ironman-red hover:underline">Privacy Policy</Link>.
        </p>
        <button
          type="button"
          onClick={accept}
          className="tap-target focus-ring shrink-0 rounded-lg bg-ironman-navy px-4 py-2 text-sm font-semibold text-white"
        >
          Accept
        </button>
      </div>
    </section>
  )
}
