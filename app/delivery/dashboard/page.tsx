import { PortalShell } from '@/components/layout/portal-shell'
import { ComesLater } from '@/components/ui/comes-later'

export default function DeliveryDashboardPage() {
  return (
    <PortalShell title="My visits" subtitle="Delivery" right="DELIVER">
      <ComesLater what="Your visits of today" step="step 1.3" />
    </PortalShell>
  )
}
