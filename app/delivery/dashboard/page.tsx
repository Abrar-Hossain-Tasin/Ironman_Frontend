import { PortalShell } from '@/components/layout/portal-shell'
import { Suspense } from 'react'
import { DeliveryDay } from '@/components/delivery/delivery-day'

export default function DeliveryDashboardPage() {
  return (
    <PortalShell title="My visits" subtitle="Delivery" right="DELIVER">
      <Suspense>
        <DeliveryDay />
      </Suspense>
    </PortalShell>
  )
}
