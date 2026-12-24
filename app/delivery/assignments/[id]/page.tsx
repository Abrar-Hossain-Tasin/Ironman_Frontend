import { DeliveryAssignmentDetail } from '@/components/delivery/delivery-assignment-detail'
import { PortalShell } from '@/components/layout/portal-shell'

export default async function DeliveryAssignmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  return (
    <PortalShell title="Assignment Detail" subtitle="Delivery man app" right="DELIVER">
      <DeliveryAssignmentDetail id={id} />
    </PortalShell>
  )
}
