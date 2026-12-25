import { Claims } from '@/components/claims/claims'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminIssuesPage() {
  return (
    <PortalShell title="Customer reports" right="CLAIMS">
      <Claims />
    </PortalShell>
  )
}
