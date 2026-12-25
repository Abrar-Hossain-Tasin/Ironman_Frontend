import { Suspense } from 'react'
import { PortalShell } from '@/components/layout/portal-shell'
import { OrderWizard } from '@/components/orders/order-wizard'

export default function NewOrderPage() {
  return (
    <PortalShell title="Place a new order" right="BOOK" back="/customer/dashboard" ownBar>
      <Suspense>
        <OrderWizard />
      </Suspense>
    </PortalShell>
  )
}
