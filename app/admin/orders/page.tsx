import { Suspense } from 'react'
import { AdminOrders } from '@/components/admin/admin-orders'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminOrdersPage() {
  return (
    <PortalShell title="Orders" right="SEE_ALL_ORDERS">
      <Suspense>
        <AdminOrders />
      </Suspense>
    </PortalShell>
  )
}
