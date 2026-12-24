import { PortalShell } from '@/components/layout/portal-shell'
import { ComesLater } from '@/components/ui/comes-later'

export default function AdminPaymentsPage() {
  return (
    <PortalShell title="Payments" subtitle="Office" right="CHECK_PAYMENTS">
      <ComesLater what="Cash and bKash numbers of all orders" step="step 1.5" />
    </PortalShell>
  )
}
