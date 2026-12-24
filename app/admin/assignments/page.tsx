import { AdminPlanning } from '@/components/admin/admin-planning'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminPlanningPage() {
  return (
    <PortalShell title="Plan the visits" subtitle="Office" right="PLAN_WORK">
      <AdminPlanning />
    </PortalShell>
  )
}
