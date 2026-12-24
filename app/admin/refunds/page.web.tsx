import { PortalShell } from '@/components/layout/portal-shell'
import { ComesLater } from '@/components/ui/comes-later'

export default function AdminRefundsPage() {
  return (
    <PortalShell title="Refunds" subtitle="Office" right="REFUNDS">
      <ComesLater what="Money that customers get back" step="part 4" />
    </PortalShell>
  )
}
