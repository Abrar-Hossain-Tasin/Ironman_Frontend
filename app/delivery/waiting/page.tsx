import { PortalShell } from '@/components/layout/portal-shell'
import { WaitingTaps } from '@/components/delivery/waiting-taps'

export default function WaitingPage() {
  return (
    <PortalShell title="Waiting to be sent" subtitle="Delivery" right="DELIVER">
      <WaitingTaps />
    </PortalShell>
  )
}
