import { PortalShell } from '@/components/layout/portal-shell'
import { ComesLater } from '@/components/ui/comes-later'

export default function WorkerDashboardPage() {
  return (
    <PortalShell title="Shop" subtitle="Work in the shop" right="SHOP_WORK">
      <ComesLater what="The board of the shop" step="step 1.4" />
    </PortalShell>
  )
}
