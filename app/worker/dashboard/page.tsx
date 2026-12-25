import { PortalShell } from '@/components/layout/portal-shell'
import { ShopFloor } from '@/components/shop/shop-floor'

export default function WorkerDashboardPage() {
  return (
    <PortalShell title="Shop" right="SHOP_WORK">
      <ShopFloor />
    </PortalShell>
  )
}
