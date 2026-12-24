import { Suspense } from 'react'
import { PortalShell } from '@/components/layout/portal-shell'
import { OrderWizard } from '@/components/orders/order-wizard'

export default function NewOrderPage() {
  return (
    <PortalShell title="Place New Order" subtitle="Customer portal" right="BOOK">
      <Suspense>
        <OrderWizard />
      </Suspense>
    </PortalShell>
  )
}
