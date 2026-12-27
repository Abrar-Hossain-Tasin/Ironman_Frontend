'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { addressText } from '@/components/customer/address-editor'
import { OrderTable } from '@/components/orders/order-table'
import { mainButton } from '@/components/ui/form'
import { MetricCard } from '@/components/ui/metric-card'
import { LoadError } from '@/components/ui/load-error'
import { DashboardSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { issueNames, solutionNames } from '@/lib/claims'
import { dayOf, dayText, momentText } from '@/lib/days'
import { formatBdt, localPhone } from '@/lib/utils'
import type { CustomerDetailResponse } from '@/types'

const card = 'card p-5 sm:p-6'

export function AdminCustomerDetail({ customerId }: { customerId: string }) {
  const books = useRight('BOOK_FOR_CALLER')
  const [customer, setCustomer] = useState<CustomerDetailResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [asked, setAsked] = useState(0)
  const reload = () => setAsked((times) => times + 1)

  useEffect(() => {
    let old = false
    apiFetch<CustomerDetailResponse>(`/admin/customers/${customerId}`)
      .then((next) => !old && setCustomer(next))
      .catch((err) => !old && setError(err instanceof Error ? err.message : 'The customer could not be loaded.'))
    return () => {
      old = true
    }
  }, [customerId, asked])

  if (!customer) return error ? <LoadError text={error} onRetry={reload} /> : <DashboardSkeleton />
  return (
    <div className="space-y-6">
      <section className={card} aria-label="Customer">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="flex flex-wrap items-center gap-3 text-xl font-bold">
              <span translate="no">{customer.fullName}</span>
              {customer.active ? null : <Badge label="Switched off" tone="gray" />}
            </h2>
            {customer.phone ? (
              <a href={`tel:${customer.phone}`} className="link inline-block py-1">
                {localPhone(customer.phone)}
              </a>
            ) : null}
            {customer.email ? (
              <p className="text-muted">
                <span translate="no">{customer.email}</span>
                {customer.emailVerified ? null : <span className="ml-2 text-sm font-bold text-warn">Email not verified</span>}
              </p>
            ) : null}
            <p className="text-sm text-muted">Joined {dayText(dayOf(customer.createdAt), false)}</p>
          </div>
          {books && customer.active ? (
            <Link href={`/admin/orders/new?customer=${customer.id}`} className={mainButton}>
              Book for this customer
            </Link>
          ) : null}
        </div>
        {customer.addresses.length ? (
          <ul className="lines mt-4 border-t border-line pt-1">
            {customer.addresses.map((address) => (
              <li key={address.id} className="py-3">
                <p className="flex flex-wrap items-center gap-2 font-bold">
                  {address.label}
                  {address.defaultAddress ? <span className="pill bg-good-soft text-good">Default address</span> : null}
                </p>
                <p className="text-sm text-muted">{addressText(address)}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Orders" value={String(customer.orderCount)} icon="ListChecks" />
        <MetricCard label="Total ordered" value={formatBdt(customer.totalSpent)} icon="Wallet" />
        <MetricCard label="Open reports" value={String(customer.openIssues)} icon="MessageSquareWarning" />
      </div>

      <section aria-label="Orders">
        <h2 className="mb-3 text-xl font-bold">Orders</h2>
        {customer.orders.length ? <OrderTable orders={customer.orders} forOffice /> : <p className="card p-6 font-bold">No orders yet.</p>}
      </section>

      {customer.issues.length ? (
        <section className={card} aria-label="Reports of this customer">
          <h2 className="heading">Reports of this customer</h2>
          <ul className="lines mt-1">
            {customer.issues.map((issue) => (
              <li key={issue.id} className="py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold">
                    {issueNames[issue.type]}
                    {issue.piece ? `: ${issue.piece}` : ''}
                  </p>
                  <Badge label={issue.solution ? 'Answered' : 'No answer yet'} tone={issue.solution ? 'gray' : 'red'} />
                </div>
                <p className="text-sm text-muted">
                  {issue.orderNumber}, {momentText(issue.createdAt)}
                </p>
                <p translate="no">{issue.description}</p>
                {issue.solution ? (
                  <p className="mt-1 text-sm">
                    {solutionNames[issue.solution]}
                    {issue.amount ? `, ${formatBdt(issue.amount)}` : ''}: “{issue.answer}”
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
