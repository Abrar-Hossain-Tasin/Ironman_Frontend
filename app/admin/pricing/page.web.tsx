import { AdminPricing } from '@/components/admin/admin-pricing'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminPricingPage() {
  return (
    <PortalShell title="Pricing Management" subtitle="Management panel" right="PRICES">
      <AdminPricing />
    </PortalShell>
  )
}
