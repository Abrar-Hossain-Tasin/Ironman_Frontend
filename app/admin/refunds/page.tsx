import { AdminRefunds } from '@/components/admin/admin-refunds'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminRefundsPage() {
  return (
    <PortalShell title="Refunds" subtitle="Management panel" right="REFUNDS">
      <AdminRefunds />
    </PortalShell>
  )
}
