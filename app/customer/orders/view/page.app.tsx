'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { CustomerOrderDetail } from '@/components/customer/customer-order-detail'
import { PortalShell } from '@/components/layout/portal-shell'

/** The app has no server that could make a page for each number, so the number stands behind the question mark. */
export default function CustomerOrderViewPage() {
  return (
    <PortalShell title="Your order" subtitle="Customer portal" right="BOOK">
      <Suspense>
        <ChosenOrder />
      </Suspense>
    </PortalShell>
  )
}

function ChosenOrder() {
  const id = useSearchParams().get('id')
  return id ? <CustomerOrderDetail key={id} id={id} /> : null
}
