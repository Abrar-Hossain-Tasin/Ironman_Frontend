import type { Metadata } from 'next'
import { Suspense } from 'react'
import { OrderByPhone } from '@/components/admin/order-by-phone'
import { PortalShell } from '@/components/layout/portal-shell'

export const metadata: Metadata = { title: 'Order by phone' }

export default function OrderByPhonePage() {
  return (
    <PortalShell title="Order by phone" subtitle="Management panel" right="BOOK_FOR_CALLER">
      <Suspense>
        <OrderByPhone />
      </Suspense>
    </PortalShell>
  )
}
