import { AdminCustomers } from '@/components/admin/admin-customers'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminCustomersPage() {
  return (
    <PortalShell title="Customers" right="CUSTOMERS">
      <AdminCustomers />
    </PortalShell>
  )
}
