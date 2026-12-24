import { CustomerOrderDetail } from '@/components/customer/customer-order-detail'
import { PortalShell } from '@/components/layout/portal-shell'

export default async function CustomerOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  return (
    <PortalShell title="Order Detail" subtitle="Order detail" right="BOOK">
      <CustomerOrderDetail id={id} />
    </PortalShell>
  )
}
