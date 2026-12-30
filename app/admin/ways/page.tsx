import { AdminWays } from '@/components/admin/admin-ways'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminWaysPage() {
  return (
    <PortalShell title="Follow the delivery men" right="SEE_WAYS">
      <AdminWays />
    </PortalShell>
  )
}
