import { AdminLanding } from '@/components/admin/admin-landing'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminLandingPage() {
  return (
    <PortalShell title="Landing page" right="NEWS">
      <AdminLanding />
    </PortalShell>
  )
}
