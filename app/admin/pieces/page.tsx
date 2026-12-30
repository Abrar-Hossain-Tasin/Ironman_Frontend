import { PortalShell } from '@/components/layout/portal-shell'
import { AllPlaces } from '@/components/shop/all-places'

export default function AdminPiecesPage() {
  return (
    <PortalShell title="All pieces" right="SEE_PLACES">
      <AllPlaces />
    </PortalShell>
  )
}
