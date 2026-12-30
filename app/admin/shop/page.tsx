import { ShopFacePage } from '@/components/admin/shop-face'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminShopPage() {
  return (
    <PortalShell title="Name and texts" right="SHOP_FACE">
      <ShopFacePage />
    </PortalShell>
  )
}
