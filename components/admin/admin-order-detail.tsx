'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { customerPage } from '@/lib/menu'
import { toast } from '@/lib/toast'
import { GiveVisits } from '@/components/admin/give-visits'
import { OfficePayment } from '@/components/admin/office-payment'
import { StopWork } from '@/components/admin/stop-work'
import { OrderMessages } from '@/components/admin/order-messages'
import { OrderHistory } from '@/components/admin/order-history'
import { ChangeCount } from '@/components/admin/change-count'
import { NeverCame } from '@/components/admin/never-came'
import { OrderNotes } from '@/components/admin/order-notes'
import { OrderCancelPanel } from '@/components/customer/order-cancel-panel'
import { Bill } from '@/components/orders/bill'
import { ExtraPieces } from '@/components/admin/extra-pieces'
import { CountLine } from '@/components/orders/count-line'
import { ItemLines } from '@/components/orders/item-lines'
import { MissedVisits } from '@/components/orders/missed-visits'
import { MissingPieces } from '@/components/orders/missing-pieces'
import { MoveVisits } from '@/components/orders/move-visits'
import { PieceNotes } from '@/components/orders/piece-notes'
import { PaymentPanel } from '@/components/orders/payment-panel'
import { SameDayMark, SameDayNote } from '@/components/orders/same-day'
import { StoppedWork } from '@/components/orders/stopped-work'
import { ReportPanel } from '@/components/claims/report-panel'
import { VisitCard } from '@/components/orders/visit-card'
import { LiveLocationPanel } from '@/components/tracking/live-location-panel'
import { plainButton } from '@/components/ui/form'
import { LoadError, NotThere } from '@/components/ui/load-error'
import { DetailSkeleton } from '@/components/ui/skeleton'
import { PartBadge, OrderBadge } from '@/components/ui/status-badge'
import { TrackingTimeline } from '@/components/ui/tracking-timeline'
import { apiFetch } from '@/lib/api'
import { isNotThere } from '@/lib/api-base'
import { useRight } from '@/lib/auth-store'
import { dayText } from '@/lib/days'
import { canChangeClothes, isOnTheRoad, needsNewTime, partNames, pieces } from '@/lib/orders'
import { isForSameDay } from '@/lib/same-day'
import { useOrderLiveLocation } from '@/lib/use-live-location'
import { useRefresh } from '@/lib/use-refresh'
import { localPhone, personName } from '@/lib/utils'
import type { OrderResponse, PlanResponse, StopResponse, TrackingEvent } from '@/types'

const card = 'card p-5 sm:p-6'

export function AdminOrderDetail({ id }: { id: string }) {
  const plansWork = useRight('PLAN_WORK')
  const seesCustomers = useRight('CUSTOMERS')
  const reports = useRight('REPORT')
  const [order, setOrder] = useState<OrderResponse | null>(null)
  const [tracking, setTracking] = useState<TrackingEvent[]>([])
  const [deliveryMen, setDeliveryMen] = useState<PlanResponse['deliveryMen']>([])
  const [error, setError] = useState<string | null>(null)
  const [isGone, setIsGone] = useState(false)
  const [moving, setMoving] = useState(false)
  const [giving, setGiving] = useState<StopResponse | null>(null)
  const onTheRoad = Boolean(plansWork && order && isOnTheRoad(order))
  const live = useOrderLiveLocation(order?.id, null, onTheRoad)

  const load = useCallback(async () => {
    try {
      const [nextOrder, nextTracking] = await Promise.all([
        apiFetch<OrderResponse>(`/orders/${id}`),
        apiFetch<TrackingEvent[]>(`/orders/${id}/tracking`)
      ])
      setOrder(nextOrder)
      setTracking(nextTracking)
      setError(null)
    } catch (err) {
      setIsGone(isNotThere(err))
      setError(err instanceof Error ? err.message : 'The order could not be loaded.')
    }
  }, [id])

  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 30, !moving && !giving)

  useEffect(() => {
    if (plansWork) apiFetch<PlanResponse>('/admin/stops').then((plan) => setDeliveryMen(plan.deliveryMen), () => {})
  }, [plansWork])

  if (!order && isGone) return <NotThere text="There is no such order." href="/admin/orders" way="See all orders" />
  if (!order) return error ? <LoadError text={error} onRetry={load} /> : <DetailSkeleton />

  const { customer } = order
  const canGive = (visit: StopResponse) =>
    plansWork && ['open', 'planned', 'on_the_way', 'arrived'].includes(visit.state) && !(visit.kind === 'delivery' && order.status === 'out_for_delivery')

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-6">
        <section className={card}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">{order.orderNumber}</h2>
              <p>
                {seesCustomers ? (
                  <Link href={customerPage(customer.id)} className="link py-2">
                    {personName(customer.fullName)}
                  </Link>
                ) : (
                  personName(customer.fullName)
                )}
                {customer.phone ? (
                  <>
                    ,{' '}
                    <a href={`tel:${customer.phone}`} className="link py-2">
                      {localPhone(customer.phone)}
                    </a>
                  </>
                ) : null}
              </p>
              <p className="text-sm text-muted">
                {pieces(order.pieces)}, promised for {dayText(order.promisedDay, false)}
                {order.bagNumber ? `, bag ${order.bagNumber}` : ''}
                {order.parcelWith ? `. The parcel is with ${order.parcelWith}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {isForSameDay(order) ? <SameDayMark /> : null}
              <OrderBadge order={order} />
            </div>
          </div>
          {order.withWhoLeft ? <p className="note-bad mt-3 font-bold">{`The clothes are with ${order.withWhoLeft}, who does not work here any more. Please get them back.`}</p> : null}
          {order.parts.length > 1 ? (
            <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold">
              {order.parts.map((part) => (
                <li key={part.id} className="flex items-center gap-2">
                  {partNames[part.kind]} <PartBadge step={part.step} />
                </li>
              ))}
            </ul>
          ) : null}
          {order.cancelReason ? <p className="note-bad mt-3 text-sm">Cancelled: “{order.cancelReason}”</p> : null}
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {[order.pickup, order.delivery].map((visit) => (
              <VisitCard key={visit.id} visit={visit} other={visit === order.delivery ? order.pickup : undefined} customerPhone={customer.phone} forOffice>
                {canGive(visit) ? (
                  <button type="button" className={`${plainButton} mt-3`} onClick={() => setGiving(visit)}>
                    {visit.deliveryMan ? 'Reassign' : 'Assign a delivery man'}
                  </button>
                ) : null}
              </VisitCard>
            ))}
          </div>
          <StoppedWork order={order} forOffice onChanged={plansWork ? setOrder : undefined} />
          <MissedVisits order={order} forOffice>
            {plansWork ? (
              <button type="button" onClick={() => setMoving(true)} className={`${plainButton} mt-3`}>
                Choose a new time
              </button>
            ) : null}
          </MissedVisits>
          {plansWork ? (
            <div className="mt-5 flex flex-wrap gap-3">
              {(order.canMovePickup || order.canMoveDelivery) && !needsNewTime(order) ? (
                <button type="button" onClick={() => setMoving(true)} className={plainButton}>
                  Change time or address
                </button>
              ) : null}
              <OrderCancelPanel order={order} forOffice onCancelled={() => void load()} />
              <StopWork order={order} onChanged={setOrder} />
            </div>
          ) : null}
        </section>

        <section className={card}>
          <h2 className="heading">Clothes</h2>
          <ItemLines items={order.items} />
          <CountLine order={order} forOffice />
          <MissingPieces order={order} />
          {plansWork && order.missingPieces.length > 0 ? <NeverCame order={order} onChanged={() => void load()} /> : null}
          {plansWork && canChangeClothes(order) ? <ChangeCount order={order} onChanged={() => void load()} /> : null}
          <PieceNotes order={order} forOffice onChanged={plansWork ? setOrder : undefined} />
          {plansWork && order.waitingPieces > 0 ? <ExtraPieces order={order} onAnswered={() => void load()} /> : null}
          {order.specialInstructions ? <p className="well mt-3 px-4 py-3 text-sm">“{order.specialInstructions}”</p> : null}
          <div className="mt-4">
            <Bill
              services={order.servicesTotal}
              delivery={order.deliveryCharge}
              extraTrips={order.extraTripCharge}
              sameDay={order.sameDay?.charge}
              discount={order.discountAmount}
              couponCode={order.couponCode}
              credit={order.creditAmount}
              total={order.totalAmount}
            />
            <SameDayNote order={order} />
          </div>
          {order.money.due > 0 ? <p className="mt-2 text-sm text-muted">The customer wants to pay {order.paymentMethod === 'cod' ? 'in cash' : 'with bKash'}.</p> : null}
        </section>

        <PaymentPanel order={order} forOffice onChanged={setOrder}>
          <OfficePayment order={order} onChanged={setOrder} />
        </PaymentPanel>
        {reports ? <ReportPanel order={order} forOffice /> : null}
      </div>

      <div className="space-y-6">
        {onTheRoad ? <LiveLocationPanel title="Delivery man’s location" location={live.location} path={live.path} state={live.state} error={live.error} /> : null}
        <OrderNotes orderId={order.id} canWrite={plansWork} />
        <section className={card}>
          <TrackingTimeline events={tracking} />
        </section>
        <OrderHistory orderId={order.id} />
        <OrderMessages orderId={order.id} customer={customer.fullName} state={`${order.status} ${order.totalAmount} ${order.pickup.day} ${order.delivery.day}`} />
      </div>

      {moving ? <MoveVisits order={order} forOffice onMoved={() => void load()} onClose={() => setMoving(false)} /> : null}
      {giving ? (
        <GiveVisits
          visits={[giving]}
          deliveryMen={deliveryMen}
          onGiven={(message) => {
            toast.success(message)
            void load()
          }}
          onClose={() => setGiving(null)}
        />
      ) : null}
    </div>
  )
}
