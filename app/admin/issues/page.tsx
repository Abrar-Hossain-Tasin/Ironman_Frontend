import { AdminIssues } from '@/components/admin/admin-issues'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminIssuesPage() {
  return (
    <PortalShell title="Issue queue" subtitle="Management panel" right="CLAIMS">
      <AdminIssues />
    </PortalShell>
  )
}
