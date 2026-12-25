import { Decisions } from '@/components/claims/decisions'
import { PortalShell } from '@/components/layout/portal-shell'

export default function DecisionsPage() {
  return (
    <PortalShell title="To decide" right="DECIDE">
      <Decisions />
    </PortalShell>
  )
}
