import { AdminBroadcasts } from '@/components/admin/admin-broadcasts'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminBroadcastsPage() {
  return (
    <PortalShell title="Broadcasts" right="NEWS">
      <AdminBroadcasts />
    </PortalShell>
  )
}
