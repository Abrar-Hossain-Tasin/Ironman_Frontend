import type { Metadata } from 'next'
import { AdminHistory } from '@/components/admin/admin-history'
import { PortalShell } from '@/components/layout/portal-shell'

export const metadata: Metadata = { title: 'Who changed what' }

export default function AdminHistoryPage() {
  return (
    <PortalShell title="Who changed what" subtitle="Management panel" right="HISTORY">
      <AdminHistory />
    </PortalShell>
  )
}
