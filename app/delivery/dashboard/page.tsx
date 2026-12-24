import { DeliveryDashboard } from '@/components/delivery/delivery-dashboard'
import { PortalShell } from '@/components/layout/portal-shell'

export default function DeliveryDashboardPage() {
  return (
    <PortalShell title="Delivery Dashboard" subtitle="Delivery man app" right="DELIVER">
      <DeliveryDashboard />
    </PortalShell>
  )
}
