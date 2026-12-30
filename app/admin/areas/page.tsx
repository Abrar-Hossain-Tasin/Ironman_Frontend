import { AdminAreas } from '@/components/admin/admin-areas'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminAreasPage() {
  return (
    <PortalShell title="Areas and times" right="AREAS">
      <AdminAreas />
    </PortalShell>
  )
}
