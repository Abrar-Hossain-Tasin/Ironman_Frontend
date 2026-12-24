import { CustomerProfile } from '@/components/customer/customer-profile'
import { PortalShell } from '@/components/layout/portal-shell'

export default function CustomerProfilePage() {
  return (
    <PortalShell title="Profile & Addresses" subtitle="Customer portal" right="BOOK">
      <CustomerProfile />
    </PortalShell>
  )
}
