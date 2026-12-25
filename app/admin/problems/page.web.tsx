import { AdminProblems } from '@/components/admin/admin-problems'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminProblemsPage() {
  return (
    <PortalShell title="Problems of today" subtitle="Each one with a name beside it" right="PROBLEMS">
      <AdminProblems />
    </PortalShell>
  )
}
