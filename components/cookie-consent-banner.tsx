'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { recall, remember } from '@/lib/memory'

const COOKIE_KEY = 'ironman-cookie-consent'

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    setVisible(recall(COOKIE_KEY) !== 'accepted')
  }, [])

  function accept() {
    remember(COOKIE_KEY, 'accepted')
    setVisible(false)
  }

  if (!visible) return null

  return (
    // At the end of the page and sticky, so it has room of its own and never hides the last button. Not beside the work of
    // somebody who is signed in: the big buttons at the bottom would lie below it, and on the way in it was there already.
    // And not together with a box above the page: one thing after the other. On the smallest phones it only stands at the end
    // of the page, because there it would lie on the big buttons of the first screen
    <section className="sticky bottom-0 z-30 border-t border-line bg-surface shadow-dock max-[359px]:static [body:has([data-portal])_&]:hidden [body:has([aria-modal=true])_&]:hidden" aria-label="Cookies">
      {/* One low line also on a small phone, or it lies on the buttons above it */}
      <div className="container-page flex items-center justify-between gap-x-3 py-1.5 sm:py-2.5">
        <p className="min-w-0 flex-1 text-xs sm:text-sm">
          Essential cookies only.{' '}
          <Link href="/legal/privacy" className="font-bold text-ironman-red-dark underline underline-offset-4">
            Learn more
          </Link>
        </p>
        <button type="button" onClick={accept} className="btn-plain flex-none whitespace-nowrap px-4 sm:px-5">
          OK
        </button>
      </div>
    </section>
  )
}
