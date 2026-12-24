import { CustomerDashboard } from '@/components/customer/customer-dashboard'
import { PortalShell } from '@/components/layout/portal-shell'

export default function CustomerDashboardPage() {
  return (
    <PortalShell title="Customer Dashboard" subtitle="Customer portal" right="BOOK">
      <CustomerDashboard />
    </PortalShell>
  )
}
