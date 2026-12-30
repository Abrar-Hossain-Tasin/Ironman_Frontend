'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { AdminOrderDetail } from '@/components/admin/admin-order-detail'
import { PortalShell } from '@/components/layout/portal-shell'

/** The app has no server that could make a page for each number, so the number stands behind the question mark. */
export default function AdminOrderViewPage() {
  return (
    <PortalShell title="Order" right="SEE_ALL_ORDERS" back="/admin/orders">
      <Suspense>
        <ChosenOrder />
      </Suspense>
    </PortalShell>
  )
}

function ChosenOrder() {
  const id = useSearchParams().get('id')
  return id ? <AdminOrderDetail key={id} id={id} /> : null
}
