'use client'

import { useEffect, useState } from 'react'
import { CustomerDashboard } from '@/components/customer/customer-dashboard'
import { HomeBanner } from '@/components/customer/home-banner'
import { HomeScreenHint } from '@/components/home-screen-hint'
import { News } from '@/components/public/news'
import { apiFetch, endpoints } from '@/lib/api'
import { isApp } from '@/lib/phone'
import type { LandingResponse } from '@/types'

/**
 * The customer's first page. The app has no landing page, so what the office writes for that one stands here:
 * offers and hero in the banner, notices in the line at the top, and the box opens by itself.
 */
export function CustomerHome() {
  const [landing, setLanding] = useState<LandingResponse | null>(null)

  useEffect(() => {
    // Without an answer there is no news, and the page is complete without it
    Promise.all([apiFetch<LandingResponse>(endpoints.landing), apiFetch<string[]>('/coupons/used').catch((): string[] => [])]).then(
      // Nobody has to look at an offer that is used up for them
      ([next, used]) => setLanding({ ...next, announcements: next.announcements.filter((one) => !one.couponCode || !used.includes(one.couponCode)) }),
      () => {}
    )
  }, [])

  return (
    <>
      {landing ? <News news={landing.announcements} opens={isApp} line={isApp ? 'notices' : 'all'} className="mb-6" /> : null}
      <HomeScreenHint closes className="mb-6" />
      <CustomerDashboard banner={isApp && landing ? <HomeBanner landing={landing} /> : null} />
    </>
  )
}
