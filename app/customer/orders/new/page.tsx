import { PortalShell } from '@/components/layout/portal-shell'
import { OrderWizard } from '@/components/orders/order-wizard'

export default async function NewOrderPage({
  searchParams
}: {
  searchParams?: Promise<{ reorder?: string }>
}) {
  const resolvedSearchParams = await searchParams

  return (
    <PortalShell title="Place New Order" subtitle="Customer portal" right="BOOK">
      <OrderWizard reorderOrderId={resolvedSearchParams?.reorder} />
    </PortalShell>
  )
}
