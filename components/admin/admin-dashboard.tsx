'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { MoneyToday } from '@/components/admin/money-today'
import { OpenProblems } from '@/components/admin/open-problems'
import { OrderTable } from '@/components/orders/order-table'
import { MetricCard } from '@/components/ui/metric-card'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { dayText, momentText, today } from '@/lib/days'
import { officeOrderPage } from '@/lib/menu'
import { activeStatuses, isOpenVisit } from '@/lib/orders'
import { useOrderSearch } from '@/lib/use-order-search'
import { LoadError } from '@/components/ui/load-error'
import { useRefresh } from '@/lib/use-refresh'
import type { OpenDay, OrderNoteResponse, PlanResponse } from '@/types'

export function AdminDashboard() {
  const plansWork = useRight('PLAN_WORK')
  const seesProblems = useRight('PROBLEMS')
  const seesMoney = useRight('SEE_MONEY')
  const [plan, setPlan] = useState<PlanResponse | null>(null)
  const [notes, setNotes] = useState<OrderNoteResponse[]>([])
  const [nobody, setNobody] = useState<OpenDay[]>([])
  const recent = useOrderSearch({}, 10)
  const active = useOrderSearch({ status: activeStatuses }, 1)

  const load = useCallback(async () => {
    apiFetch<OrderNoteResponse[]>('/admin/orders/notes').then(setNotes, () => {})
    if (!plansWork) return
    apiFetch<OpenDay[]>('/admin/stops/nobody').then(setNobody, () => {})
    await apiFetch<PlanResponse>('/admin/stops').then(setPlan, () => {})
  }, [plansWork])
  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 30)

  const count = (states: string[]) => String(plan?.stops.filter((row) => states.includes(row.stop.state)).length ?? '–')
  const atWork = [...new Set(plan?.stops.filter((row) => ['on_the_way', 'arrived'].includes(row.stop.state)).map((row) => row.stop.deliveryMan ?? ''))].filter(Boolean)
  const laterDays = nobody.filter((one) => one.day > today())
  const toDo = plan?.stops.filter((row) => isOpenVisit(row.stop)).length

  // First for whose work the money is, and for the owner after the visits
  const money = seesMoney ? <MoneyToday /> : null

  return (
    <div className="space-y-8">
      {plansWork ? null : money}
      {plan?.leftOver.length ? (
        <Link href="/admin/assignments" className="note-bad flex items-center justify-between gap-3 font-bold">
          <span>{plan.leftOver.length === 1 ? 'One visit was' : `${plan.leftOver.length} visits were`} not done on the planned day. Look at them now.</span>
          <ChevronRight className="h-5 w-5 flex-none" aria-hidden />
        </Link>
      ) : null}
      {laterDays.length ? (
        <section className="note-warn" aria-label="Visits without a delivery man on the next days">
          <p className="font-bold">Visits without a delivery man on the next days</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {laterDays.map((one) => (
              <li key={one.day}>
                <Link href={`/admin/assignments?day=${one.day}&who=nobody`} className="btn-plain px-4">
                  {dayText(one.day)}: <strong className="text-bad">{one.visits}</strong>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,9rem),1fr))] gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Open orders" value={String(active.found?.totalElements ?? '–')} icon="PackageCheck" href="/admin/orders?status=active" />
        {plansWork ? (
          <>
            <MetricCard label={plan?.stops.length ? `Visits still to do, of ${plan.stops.length} today` : 'Visits still to do today'} value={String(toDo ?? '–')} icon="Truck" href="/admin/assignments" />
            <MetricCard label="Unassigned today" value={count(['open'])} icon="TriangleAlert" href="/admin/assignments?who=nobody" />
            <MetricCard label={atWork.length ? `Delivery men on the way now: ${atWork.join(', ')}` : 'Delivery men on the way now'} value={plan ? String(atWork.length) : '–'} icon="Clock3" href="/admin/assignments" />
          </>
        ) : null}
      </div>
      {plansWork ? money : null}
      {seesProblems ? <OpenProblems /> : null}
      {notes.length ? (
        <section className="card p-5 sm:p-6" aria-label="Notes from the last 24 hours">
          <h2 className="heading">Notes from the last 24 hours</h2>
          <ul className="lines mt-2">
            {notes.map((note, index) => (
              <li key={index}>
                <Link href={officeOrderPage(note.orderId)} className="block py-3 hover:text-ironman-red-dark">
                  <span className="block whitespace-pre-line" translate="no">
                    {note.body}
                  </span>
                  <span className="block text-sm text-muted">
                    {note.orderNumber}, {note.writtenBy}, {momentText(note.createdAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section aria-label="Latest orders">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Latest orders</h2>
          <Link href="/admin/orders" className="btn-text">
            All orders
          </Link>
        </div>
        {recent.error ? <LoadError text={recent.error} onRetry={recent.reload} className="mb-4" /> : null}
        {!recent.found ? (
          <TableSkeleton rows={6} />
        ) : recent.found.content.length ? (
          <OrderTable orders={recent.found.content} withCustomer />
        ) : (
          <p className="card p-6 font-bold">No orders yet.</p>
        )}
      </section>
    </div>
  )
}
