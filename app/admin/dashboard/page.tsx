import { AdminDashboard } from '@/components/admin/admin-dashboard'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminDashboardPage() {
  return (
    <PortalShell title="Admin Dashboard" subtitle="Management panel" right="SEE_ALL_ORDERS">
      <AdminDashboard />
    </PortalShell>
  )
}
