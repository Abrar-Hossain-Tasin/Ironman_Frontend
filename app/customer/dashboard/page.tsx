import { CustomerDashboard } from '@/components/customer/customer-dashboard'
import { HomeScreenHint } from '@/components/home-screen-hint'
import { PortalShell } from '@/components/layout/portal-shell'
import { CustomerNews } from '@/components/public/news'

export default function CustomerDashboardPage() {
  return (
    <PortalShell title="My dashboard" right="BOOK">
      <CustomerNews />
      <HomeScreenHint closes className="mb-6" />
      <CustomerDashboard />
    </PortalShell>
  )
}
