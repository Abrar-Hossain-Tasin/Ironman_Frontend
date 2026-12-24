import { AdminCash } from '@/components/admin/admin-cash'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminCashPage() {
  return (
    <PortalShell title="Cash and closing the day" subtitle="Office" right="CASH">
      <AdminCash />
    </PortalShell>
  )
}
