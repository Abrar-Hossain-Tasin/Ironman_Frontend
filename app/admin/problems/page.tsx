import { AdminProblems } from '@/components/admin/admin-problems'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminProblemsPage() {
  return (
    <PortalShell title="Problems" right="PROBLEMS">
      <AdminProblems />
    </PortalShell>
  )
}
