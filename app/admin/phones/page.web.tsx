import { AdminPhones } from '@/components/admin/admin-phones'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminPhonesPage() {
  return (
    <PortalShell title="Phones" subtitle="Office" right="PLAN_WORK">
      <AdminPhones />
    </PortalShell>
  )
}
