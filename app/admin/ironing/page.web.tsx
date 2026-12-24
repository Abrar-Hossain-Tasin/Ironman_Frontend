import { AdminIroning } from '@/components/admin/admin-ironing'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminIroningPage() {
  return (
    <PortalShell title="Ironing" subtitle="Count, pay and rates" right="SEE_PAY">
      <AdminIroning />
    </PortalShell>
  )
}
