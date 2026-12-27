'use client'

import { useSearchParams } from 'next/navigation'
import { DeliveryDay } from '@/components/delivery/delivery-day'
import { PortalShell } from '@/components/layout/portal-shell'

const steps: Record<string, string> = {
  count: 'Count the clothes',
  handover: 'Hand over the parcel',
  nobody: 'Nobody opens'
}

/** At the door the menu goes away: there is one thing to do, and often the customer looks at the phone too. */
export function DeliveryPage() {
  const step = steps[useSearchParams().get('step') ?? '']
  return (
    <PortalShell title={step ?? 'Today’s work'} right="DELIVER" ownBar={Boolean(step)}>
      <DeliveryDay />
    </PortalShell>
  )
}
