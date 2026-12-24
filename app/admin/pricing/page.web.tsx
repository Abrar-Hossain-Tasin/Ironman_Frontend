import { Prices } from '@/components/admin/prices'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminPricingPage() {
  return (
    <PortalShell title="Prices" subtitle="Management panel" right="PRICES">
      <Prices />
    </PortalShell>
  )
}
