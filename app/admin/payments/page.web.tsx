import { AdminPayments } from '@/components/admin/admin-payments'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminPaymentsPage() {
  return (
    <PortalShell title="Payments" subtitle="Office" right="CHECK_PAYMENTS">
      <AdminPayments />
    </PortalShell>
  )
}
