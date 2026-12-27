import { CustomerHome } from '@/components/customer/customer-home'
import { PortalShell } from '@/components/layout/portal-shell'

export default function CustomerDashboardPage() {
  return (
    <PortalShell title="My dashboard" right="BOOK">
      <CustomerHome />
    </PortalShell>
  )
}
