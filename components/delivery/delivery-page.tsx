'use client'

import { useSyncExternalStore } from 'react'
import { useSearchParams } from 'next/navigation'
import { DeliveryDay } from '@/components/delivery/delivery-day'
import { PortalShell } from '@/components/layout/portal-shell'

const steps: Record<string, string> = {
  count: 'Count the clothes',
  handover: 'Hand over the parcel',
  nobody: 'Nobody opens'
}

const never = () => () => {}

/** At the door the menu goes away: there is one thing to do, and often the customer looks at the phone too. */
export function DeliveryPage() {
  // Without internet the page comes from what the phone has kept, and that does not know the step. So the step is read only after the page has begun
  const hasBegun = useSyncExternalStore(never, () => true, () => false)
  const wanted = useSearchParams().get('step') ?? ''
  const step = hasBegun ? steps[wanted] : undefined
  return (
    <PortalShell title={step ?? 'Today’s work'} right="DELIVER" ownBar={Boolean(step)}>
      <DeliveryDay />
    </PortalShell>
  )
}
