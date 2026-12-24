import { MyCash } from '@/components/delivery/my-cash'
import { PortalShell } from '@/components/layout/portal-shell'

export default function MyCashPage() {
  return (
    <PortalShell title="My cash" subtitle="Delivery" right="DELIVER">
      <MyCash />
    </PortalShell>
  )
}
