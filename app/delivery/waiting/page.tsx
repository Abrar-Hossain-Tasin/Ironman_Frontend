import { PortalShell } from '@/components/layout/portal-shell'
import { WaitingTaps } from '@/components/delivery/waiting-taps'

export default function WaitingPage() {
  return (
    <PortalShell title="Waiting to be sent" right="DELIVER" back="/delivery/dashboard">
      <WaitingTaps />
    </PortalShell>
  )
}
