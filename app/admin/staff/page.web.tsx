import { AdminStaff } from '@/components/admin/admin-staff'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminStaffPage() {
  return (
    <PortalShell title="Staff Management" subtitle="Management panel" right="STAFF_ACCOUNTS">
      <AdminStaff />
    </PortalShell>
  )
}
