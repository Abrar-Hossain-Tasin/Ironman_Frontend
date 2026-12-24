import { AdminOrderDetail } from '@/components/admin/admin-order-detail'
import { PortalShell } from '@/components/layout/portal-shell'

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  return (
    <PortalShell title="Admin Order Detail" subtitle="Management panel" right="SEE_ALL_ORDERS">
      <AdminOrderDetail id={id} />
    </PortalShell>
  )
}
