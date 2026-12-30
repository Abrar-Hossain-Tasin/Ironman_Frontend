import { AdminWages } from '@/components/admin/admin-wages'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminWagesPage() {
  return (
    <PortalShell title="Wages" right="SEE_PAY">
      <AdminWages />
    </PortalShell>
  )
}
