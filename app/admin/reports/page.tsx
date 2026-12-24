import { AdminReports } from '@/components/admin/admin-reports'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminReportsPage() {
  return (
    <PortalShell title="Reports" subtitle="Management panel" right="REPORTS">
      <AdminReports />
    </PortalShell>
  )
}
