import { AdminRefunds } from '@/components/admin/admin-refunds'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminRefundsPage() {
  return (
    <PortalShell title="Refunds and credits" subtitle="Office" right="REFUNDS">
      <AdminRefunds />
    </PortalShell>
  )
}
