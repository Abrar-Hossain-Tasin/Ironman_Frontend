import { AdminCoupons } from '@/components/admin/admin-coupons'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminCouponsPage() {
  return (
    <PortalShell title="Coupons" right="COUPONS">
      <AdminCoupons />
    </PortalShell>
  )
}
