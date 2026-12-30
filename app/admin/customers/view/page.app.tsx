'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { AdminCustomerDetail } from '@/components/admin/admin-customer-detail'
import { PortalShell } from '@/components/layout/portal-shell'

/** The app has no server that could make a page for each number, so the number stands behind the question mark. */
export default function AdminCustomerViewPage() {
  return (
    <PortalShell title="Customer" right="CUSTOMERS" back="/admin/customers">
      <Suspense>
        <ChosenCustomer />
      </Suspense>
    </PortalShell>
  )
}

function ChosenCustomer() {
  const id = useSearchParams().get('id')
  return id ? <AdminCustomerDetail key={id} customerId={id} /> : null
}
