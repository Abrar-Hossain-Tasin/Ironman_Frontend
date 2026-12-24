import { AdminPayments } from '@/components/admin/admin-payments'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminPaymentsPage() {
  return (
    <PortalShell title="Payment Ledger" subtitle="Management panel" right="CHECK_PAYMENTS">
      <AdminPayments />
    </PortalShell>
  )
}
