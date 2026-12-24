import { AdminAssignments } from '@/components/admin/admin-assignments'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminAssignmentsPage() {
  return (
    <PortalShell title="Assignment Board" subtitle="Management panel" right="PLAN_WORK">
      <AdminAssignments />
    </PortalShell>
  )
}
