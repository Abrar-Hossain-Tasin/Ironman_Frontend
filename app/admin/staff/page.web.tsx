import { AdminStaff } from '@/components/admin/admin-staff'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminStaffPage() {
  return (
    <PortalShell title="Staff" right="STAFF_ACCOUNTS">
      <AdminStaff />
    </PortalShell>
  )
}
