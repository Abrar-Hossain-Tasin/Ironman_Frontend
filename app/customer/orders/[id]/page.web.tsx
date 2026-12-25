import { CustomerOrderDetail } from '@/components/customer/customer-order-detail'
import { PortalShell } from '@/components/layout/portal-shell'

export default async function CustomerOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  return (
    <PortalShell title="Your order" right="BOOK" back="/customer/orders">
      <CustomerOrderDetail id={id} />
    </PortalShell>
  )
}
