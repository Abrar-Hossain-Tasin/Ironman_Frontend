'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { AlertOctagon, ArrowLeft, ListChecks, MapPin } from 'lucide-react'
import { toast } from '@/lib/toast'
import { plainButton } from '@/components/ui/form'
import { MetricCard } from '@/components/ui/metric-card'
import { DashboardSkeleton } from '@/components/ui/skeleton'
import { Badge, StatusBadge } from '@/components/ui/status-badge'
import { apiFetch, ApiError } from '@/lib/api'
import { useAuthStore, useRight } from '@/lib/auth-store'
import { issueNames, solutionNames } from '@/lib/claims'
import { dayOf, dayText, momentText } from '@/lib/days'
import { pieces } from '@/lib/orders'
import { formatBdt, localPhone, statusLabel } from '@/lib/utils'
import type { CustomerDetailResponse } from '@/types'

type Props = {
  customerId: string
}

export function AdminCustomerDetail({ customerId }: Props) {
  const token = useAuthStore((state) => state.accessToken)
  const books = useRight('BOOK_FOR_CALLER')
  const [data, setData] = useState<CustomerDetailResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    let cancelled = false
    setLoading(true)
    setError(null)
    apiFetch<CustomerDetailResponse>(`/admin/customers/${customerId}`, { token })
      .then((res) => {
        if (!cancelled) setData(res)
      })
      .catch((err) => {
        if (!cancelled) {
          if (err instanceof ApiError && err.status === 404) {
            setError('Customer not found.')
          } else {
            setError(err instanceof Error ? err.message : 'Could not load customer')
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [token, customerId])

  useEffect(() => {
    if (error) toast.error(error)
  }, [error])

  return (
    <>
      <div className="mb-4">
        <Link
          href="/admin/customers"
          className="focus-ring inline-flex items-center gap-1 text-sm font-semibold text-ironman-red hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          All customers
        </Link>
      </div>

      {loading && !data ? (
        <DashboardSkeleton />
      ) : error ? (
        null
      ) : !data ? null : (
        <div className="space-y-6">
          <header className="rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-ironman-navy">
                  {data.fullName}
                  {!data.active ? (
                    <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-600">
                      Inactive
                    </span>
                  ) : null}
                </h2>
                <p className="mt-1 text-sm text-gray-600">
                  {[localPhone(data.phone), data.email].filter(Boolean).join(' · ')}
                </p>
                {data.email && !data.emailVerified ? (
                  <p className="mt-1 text-xs font-semibold text-amber-700">Email not verified</p>
                ) : null}
                <p className="mt-1 text-xs text-gray-500">
                  Joined {dayText(dayOf(data.createdAt), false)}
                </p>
              </div>
              {books && data.active ? (
                <Link href={`/admin/orders/new?customer=${data.id}`} className={`${plainButton} inline-flex items-center`}>
                  Book for this customer
                </Link>
              ) : null}
            </div>
          </header>

          <div className="grid gap-4 md:grid-cols-3">
            <MetricCard label="Orders" value={String(data.orderCount)} icon="ListChecks" tone="red" />
            <MetricCard label="Ordered for" value={formatBdt(Number(data.totalSpent))} icon="WalletCards" tone="navy" />
            <MetricCard
              label="Open reports"
              value={String(data.openIssues)}
              icon="AlertOctagon"
              tone={data.openIssues > 0 ? 'red' : 'navy'}
            />
          </div>

          {data.addresses.length > 0 ? (
            <section className="rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft">
              <h3 className="flex items-center gap-2 text-lg font-bold text-ironman-navy">
                <MapPin className="h-5 w-5 text-ironman-red" aria-hidden />
                Saved addresses
              </h3>
              <ul className="mt-3 grid gap-2 md:grid-cols-2">
                {data.addresses.map((addr) => (
                  <li key={addr.id} className="rounded-lg bg-ironman-navy-50 p-3 text-sm">
                    <p className="font-semibold text-ironman-navy">
                      {addr.label}
                      {addr.defaultAddress ? (
                        <span className="ml-2 rounded-full bg-ironman-red px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                          Default
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-1 text-xs text-gray-600">
                      {[addr.addressLine1, addr.addressLine2, addr.area, addr.city, addr.postalCode]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft">
            <h3 className="flex items-center gap-2 text-lg font-bold text-ironman-navy">
              <ListChecks className="h-5 w-5 text-ironman-red" aria-hidden />
              Orders
            </h3>
            {data.orders.length === 0 ? (
              <p className="mt-3 text-sm text-gray-500">No orders.</p>
            ) : (
              <ul className="mt-3 divide-y divide-ironman-navy-100">
                {data.orders.map((order) => (
                  <li key={order.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <Link href={`/admin/orders/${order.id}`} className="font-semibold text-ironman-red hover:underline">
                        {order.orderNumber}
                      </Link>
                      <p className="text-xs text-gray-600">
                        {momentText(order.createdAt)}, {pieces(order.pieces)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={order.status} />
                      <span className="font-semibold text-ironman-navy">{formatBdt(Number(order.totalAmount))}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft">
            <h3 className="flex items-center gap-2 text-lg font-bold text-ironman-navy">
              <AlertOctagon className="h-5 w-5 text-ironman-red" aria-hidden />
              Reports
            </h3>
            {data.issues.length === 0 ? (
              <p className="mt-3 text-sm text-gray-500">This customer has reported nothing.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {data.issues.map((issue) => (
                  <li key={issue.id} className="rounded-lg border border-ironman-navy-100 p-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-ironman-navy">
                        {issueNames[issue.type]}
                        {issue.piece ? `: ${issue.piece}` : ''}
                      </span>
                      <Badge label={issue.solution ? 'Answered' : 'No answer yet'} tone={issue.solution ? 'gray' : 'red'} />
                    </div>
                    <p className="mt-1 text-xs text-gray-600">
                      {issue.orderNumber}, {momentText(issue.createdAt)}
                    </p>
                    <p className="mt-1 text-gray-700">{issue.description}</p>
                    {issue.solution ? (
                      <p className="mt-1 text-gray-700">
                        {solutionNames[issue.solution]}
                        {issue.amount ? `, ${formatBdt(issue.amount)}` : ''}: “{issue.answer}”
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </>
  )
}
