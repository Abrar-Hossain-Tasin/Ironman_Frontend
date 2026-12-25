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
    // somebody who is signed in: the big buttons at the bottom would lie below it, and on the way in it was there already
    <section className="sticky bottom-0 z-30 px-3 pb-3 [body:has([data-portal])_&]:hidden" aria-label="Cookies">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 rounded-3xl bg-soft py-3 pl-5 pr-3 shadow-dock">
        <p className="text-sm">
          We only use the cookies that this website needs.{' '}
          <Link href="/legal/privacy" className="font-bold text-ironman-red-dark underline underline-offset-4">
            Read more
          </Link>
        </p>
        <button type="button" onClick={accept} className="btn-plain flex-none whitespace-nowrap">
          OK
        </button>
      </div>
    </section>
  )
}
