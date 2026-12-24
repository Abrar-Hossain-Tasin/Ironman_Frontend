import { AdminOrders } from '@/components/admin/admin-orders'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminOrdersPage() {
  return (
    <PortalShell title="Order Management" subtitle="Management panel" right="SEE_ALL_ORDERS">
      <AdminOrders />
    </PortalShell>
  )
}
