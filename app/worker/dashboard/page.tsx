import { PortalShell } from '@/components/layout/portal-shell'
import { WorkerDashboard } from '@/components/worker/worker-dashboard'

export default function WorkerDashboardPage() {
  return (
    <PortalShell title="Worker Dashboard" subtitle="Wash, iron, and dry clean queue" right="SHOP_WORK">
      <WorkerDashboard />
    </PortalShell>
  )
}
