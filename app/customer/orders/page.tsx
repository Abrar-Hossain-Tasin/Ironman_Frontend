import { CustomerOrders } from '@/components/customer/customer-orders'
import { PortalShell } from '@/components/layout/portal-shell'

export default function CustomerOrdersPage() {
  return (
    <PortalShell title="Order History" subtitle="Customer portal" right="BOOK">
      <CustomerOrders />
    </PortalShell>
  )
}
