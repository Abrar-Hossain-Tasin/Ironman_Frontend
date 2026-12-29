'use client'

import { Suspense } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { plainButton } from '@/components/ui/form'
import { hourText } from '@/lib/days'
import { useFollowStore } from '@/lib/follow'
import { useFollow } from '@/lib/use-follow'
import { openLocationSettings } from '@/lib/use-share-location'

/** Tells the shop where he is, on every page, and says so on the page of the visits. There is nothing to switch. */
export function Follow({ userId }: { userId: string }) {
  useFollow(userId)
  return (
    <Suspense fallback={null}>
      <WhatTheShopSees />
    </Suspense>
  )
}

function WhatTheShopSees() {
  const { rule, sharing } = useFollowStore()
  const pathname = usePathname()
  // At the door he hands the phone to the customer, for the count and for the return. This is meant for him alone
  const isAtTheDoor = Boolean(useSearchParams().get('step'))

  if (!rule?.following || isAtTheDoor) return null
  if (rule.key && sharing === 'blocked') {
    return (
      <div className="note-warn mb-5">
        <p>The shop cannot see your location. Switch on the location of this phone, and allow the exact location. The office is told about it.</p>
        {openLocationSettings ? (
          <button type="button" className={`${plainButton} mt-3 min-h-12`} onClick={openLocationSettings}>
            Open the settings
          </button>
        ) : null}
      </div>
    )
  }
  return pathname?.startsWith('/delivery/dashboard') ? <p className="mb-4 text-sm text-muted">{`The shop sees your location from ${hourText(rule.from)} to ${hourText(rule.until)} and keeps it for 30 days.`}</p> : null
}
