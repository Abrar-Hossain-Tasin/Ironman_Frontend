'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { OrderTable } from '@/components/orders/order-table'
import { MetricCard } from '@/components/ui/metric-card'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { momentText } from '@/lib/days'
import { activeStatuses } from '@/lib/orders'
import { useOrderSearch } from '@/lib/use-order-search'
import { useRefresh } from '@/lib/use-refresh'
import type { OrderNoteResponse, PlanResponse } from '@/types'

export function AdminDashboard() {
  const plansWork = useRight('PLAN_WORK')
  const [plan, setPlan] = useState<PlanResponse | null>(null)
  const [notes, setNotes] = useState<OrderNoteResponse[]>([])
  const recent = useOrderSearch({}, 10)
  const active = useOrderSearch({ status: activeStatuses }, 1)

  const load = useCallback(async () => {
    apiFetch<OrderNoteResponse[]>('/admin/orders/notes').then(setNotes, () => {})
    if (plansWork) await apiFetch<PlanResponse>('/admin/stops').then(setPlan, () => {})
  }, [plansWork])
  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 30)

  const count = (states: string[]) => String(plan?.stops.filter((row) => states.includes(row.stop.state)).length ?? '–')

  return (
    <>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <MetricCard label="Orders not finished" value={String(active.found?.totalElements ?? '–')} icon="PackageCheck" tone="red" />
        {plansWork ? (
          <>
            <MetricCard label="Visits today" value={String(plan?.stops.length ?? '–')} icon="Truck" tone="navy" />
            <MetricCard label="Today without a delivery man" value={count(['open'])} icon="AlertOctagon" />
            <MetricCard label="On the way now" value={count(['on_the_way', 'arrived'])} icon="Clock3" />
          </>
        ) : null}
      </div>
      {plan?.leftOver.length ? (
        <Link href="/admin/assignments" className="mt-4 block rounded-lg border border-ironman-red bg-ironman-red-50 px-4 py-3 font-semibold text-ironman-red">
          {plan.leftOver.length === 1 ? 'One visit was' : `${plan.leftOver.length} visits were`} not done on the planned day. Look at them now.
        </Link>
      ) : null}
      {notes.length ? (
        <section className="mt-6 rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft">
          <h2 className="font-bold text-ironman-navy">Notes of the last 24 hours</h2>
          <ul className="mt-2 divide-y divide-ironman-navy-100 text-sm">
            {notes.map((note, index) => (
              <li key={index}>
                <Link href={`/admin/orders/${note.orderId}`} className="focus-ring block py-2 hover:bg-ironman-navy-50">
                  <span className="block whitespace-pre-line text-gray-700" translate="no">{note.body}</span>
                  <span className="block text-xs text-gray-600">
                    {note.orderNumber}, {note.writtenBy}, {momentText(note.createdAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-ironman-navy">Newest orders</h2>
        <Link href="/admin/orders" className="tap-target inline-flex items-center font-semibold text-ironman-red">
          All orders
        </Link>
      </div>
      <div className="mt-4">
        {recent.error ? <p className="font-semibold text-ironman-red">{recent.error}</p> : null}
        {!recent.found ? (
          <TableSkeleton rows={6} />
        ) : recent.found.content.length ? (
          <OrderTable orders={recent.found.content} withCustomer />
        ) : (
          <p className="rounded-lg bg-white p-5 font-semibold text-ironman-navy shadow-soft">No orders yet.</p>
        )}
      </div>
    </>
  )
}
