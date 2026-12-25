import { Claims } from '@/components/claims/claims'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminIssuesPage() {
  return (
    <PortalShell title="Reports of customers" subtitle="Damaged, lost or wrong" right="CLAIMS">
      <Claims />
    </PortalShell>
  )
}
