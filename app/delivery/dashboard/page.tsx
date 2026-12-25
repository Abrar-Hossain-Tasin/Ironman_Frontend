import { Suspense } from 'react'
import { DeliveryPage } from '@/components/delivery/delivery-page'

export default function DeliveryDashboardPage() {
  return (
    <Suspense>
      <DeliveryPage />
    </Suspense>
  )
}
