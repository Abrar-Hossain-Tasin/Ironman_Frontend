import type { Metadata } from 'next'
import { AdminHistory } from '@/components/admin/admin-history'
import { PortalShell } from '@/components/layout/portal-shell'

export const metadata: Metadata = { title: 'Change history' }

export default function AdminHistoryPage() {
  return (
    <PortalShell title="Change history" right="HISTORY">
      <AdminHistory />
    </PortalShell>
  )
}
