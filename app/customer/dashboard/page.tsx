import { CustomerDashboard } from '@/components/customer/customer-dashboard'
import { PortalShell } from '@/components/layout/portal-shell'
import { CustomerNews } from '@/components/public/news'

export default function CustomerDashboardPage() {
  return (
    <PortalShell title="My dashboard" right="BOOK">
      <CustomerNews />
      <CustomerDashboard />
    </PortalShell>
  )
}
