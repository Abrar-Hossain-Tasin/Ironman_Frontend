import { AdminMessages } from '@/components/admin/admin-messages'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminMessagesPage() {
  return (
    <PortalShell title="Messages" subtitle="Office" right="CUSTOMERS">
      <AdminMessages />
    </PortalShell>
  )
}
