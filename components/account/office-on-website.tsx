'use client'

import { ExternalLink } from 'lucide-react'
import { useShopNumbers } from '@/components/layout/shop-facts'
import { useAuthStore } from '@/lib/auth-store'
import { hasOfficePages } from '@/lib/menu'
import { isApp } from '@/lib/phone'

/** Only in the app: it has no pages of the office, and without a word people look for them in vain. */
export function OfficeOnWebsite() {
  const user = useAuthStore((state) => state.user)
  const website = useShopNumbers()?.website
  if (!isApp || !hasOfficePages(user)) return null
  return (
    <section className="well mb-5 px-4 py-3" aria-label="Your office work is on the website">
      <p className="font-bold">Your office work is on the website</p>
      <p className="text-sm">The app shows only a part of it. Orders, planning, counting envelopes and checking bKash are on the website. Sign in there with the same account.</p>
      {website ? (
        <a href={website} target="_blank" rel="noreferrer" className="btn-text">
          <ExternalLink className="h-4 w-4 flex-none" aria-hidden />
          <span className="break-all" translate="no">
            {website.replace(/^https?:\/\//, '')}
          </span>
        </a>
      ) : null}
    </section>
  )
}
