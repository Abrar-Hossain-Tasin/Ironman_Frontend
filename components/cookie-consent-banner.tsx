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
    // At the end of the page, where it hides nothing. These cookies need no yes, so nobody has to see it first. Not beside the
    // work of somebody who is signed in, and not together with a box above the page
    <section className="border-t border-line bg-surface print:hidden [body:has([data-portal])_&]:hidden [body:has([aria-modal=true])_&]:hidden" aria-label="Cookies">
      <div className="container-page flex items-center justify-between gap-x-3 py-1.5 sm:py-2.5">
        <p className="min-w-0 flex-1 text-xs sm:text-sm">
          Essential cookies only.{' '}
          <Link href="/legal/privacy" className="inline-flex min-h-11 items-center font-bold text-ironman-red-dark underline underline-offset-4">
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
