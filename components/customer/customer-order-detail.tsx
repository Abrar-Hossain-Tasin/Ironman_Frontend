'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { BkashForm } from '@/components/customer/bkash-form'
import { ReportPanel } from '@/components/claims/report-panel'
import { OrderCancelPanel } from '@/components/customer/order-cancel-panel'
import { OrderReviewPanel } from '@/components/customer/order-review-panel'
import { Bill } from '@/components/orders/bill'
import { CountLine } from '@/components/orders/count-line'
import { ItemLines } from '@/components/orders/item-lines'
import { MissedVisits } from '@/components/orders/missed-visits'
import { MissingPieces } from '@/components/orders/missing-pieces'
import { MoveVisits } from '@/components/orders/move-visits'
import { OrderTrack } from '@/components/orders/order-track'
import { PieceNotes } from '@/components/orders/piece-notes'
import { PaymentPanel } from '@/components/orders/payment-panel'
import { SameDayMark, SameDayNote } from '@/components/orders/same-day'
import { StoppedWork } from '@/components/orders/stopped-work'
import { VisitCard } from '@/components/orders/visit-card'
import { useShopNumbers } from '@/components/layout/shop-facts'
import { LiveLocationPanel } from '@/components/tracking/live-location-panel'
import { mainButton, plainButton } from '@/components/ui/form'
import { SavedNote } from '@/components/ui/saved-note'
import { LoadError, NotThere } from '@/components/ui/load-error'
import { DetailSkeleton } from '@/components/ui/skeleton'
import { OrderBadge } from '@/components/ui/status-badge'
import { TrackingTimeline } from '@/components/ui/tracking-timeline'
import { apiFetch, endpoints } from '@/lib/api'
import { isNotThere } from '@/lib/api-base'
import { isJustBooked } from '@/lib/cart'
import { dayText } from '@/lib/days'
import { keptOrder } from '@/lib/my-orders'
import { useAuthStore } from '@/lib/auth-store'
import { inWork, isAsked, isOnTheWay, needsNewTime, pieces, visitInside } from '@/lib/orders'
import { isForSameDay } from '@/lib/same-day'
import { useOrderLiveLocation } from '@/lib/use-live-location'
import { useRefresh } from '@/lib/use-refresh'
import { localPhone } from '@/lib/utils'
import type { OrderResponse, ShopNumbersResponse, TrackingEvent } from '@/types'

const card = 'card p-5 sm:p-6'

/** The office stops the work, because the shop has to put down the iron at once. */
function CallToCancel({ paysTrips }: { paysTrips: boolean }) {
  const [phone, setPhone] = useState<string | null>(null)
  useEffect(() => {
    apiFetch<ShopNumbersResponse>(endpoints.shopNumbers).then((numbers) => setPhone(numbers.shopPhone), () => {})
  }, [])
  return (
    <p className="mt-3 text-sm text-muted">
      {phone ? (
        <span>
          Would you like to cancel now? Please call us:{' '}
          <a href={`tel:${phone}`} className="link">
            {localPhone(phone)}
          </a>
          .
        </span>
      ) : (
        <span>Would you like to cancel now? Please call us.</span>
      )}{' '}
      <span>{paysTrips ? 'You pay only for the work that is completed, and for pickup and return.' : 'You pay only for the work that is completed.'}</span> <span>We show you the cost before you confirm.</span>
    </p>
  )
}

export function CustomerOrderDetail({ id }: { id: string }) {
  const [order, setOrder] = useState<OrderResponse | null>(null)
  const [tracking, setTracking] = useState<TrackingEvent[]>([])
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const userId = useAuthStore((state) => state.user?.id)
  const [error, setError] = useState<string | null>(null)
  const [isGone, setIsGone] = useState(false)
  const [moving, setMoving] = useState(false)
  const [isNew] = useState(() => isJustBooked(id))
  // The owner decides whether customers see him
  const isShown = useShopNumbers()?.customersSeeDeliveryMan !== false
  const onTheRoad = Boolean(order && isShown && isOnTheWay(order))
  const live = useOrderLiveLocation(order?.id, null, onTheRoad)

  const load = useCallback(async () => {
    try {
      const [nextOrder, nextTracking] = await Promise.all([
        apiFetch<OrderResponse>(`/orders/${id}`),
        apiFetch<TrackingEvent[]>(`/orders/${id}/tracking`)
      ])
      setOrder(nextOrder)
      setTracking(nextTracking)
      setSavedAt(null)
      setError(null)
    } catch (err) {
      const kept = await keptOrder(userId, id, err)
      if (kept) {
        setOrder((now) => now ?? kept.order)
        setSavedAt((now) => now ?? kept.savedAt)
      }
      setIsGone(isNotThere(err))
      setError(err instanceof Error ? err.message : 'The order could not be loaded.')
    }
  }, [id, userId])

  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 30, !moving)

  if (!order && isGone) return <NotThere text="There is no such order in your account." href="/customer/orders" way="See all orders" />
  if (!order) return error ? <LoadError text={error} onRetry={load} /> : <DetailSkeleton />

  const cancelled = order.status === 'cancelled'
  const isBack = order.status === 'delivered' || order.status === 'closed'
  const isWithUs = inWork.includes(order.status)

  // On a phone the map comes first while he is on the way, because the head alone fills the screen. On a big screen it stands beside it
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="contents lg:block lg:space-y-6">
        <div className="space-y-6 empty:hidden max-lg:-order-2">
        <SavedNote savedAt={savedAt} />
        {isNew && !cancelled ? (
          <p role="status" className="note-good font-bold">
            <span>Your booking is done.</span> <span>{`We collect your clothes ${visitInside(order.pickup)}.`}</span>
          </p>
        ) : null}
        {order.pieceNotes.some(isAsked) ? (
          <section className={card}>
            <h2 className="heading">We need your answer</h2>
            <PieceNotes order={order} only="asked" onChanged={savedAt ? undefined : setOrder} />
          </section>
        ) : null}
        <section className={card}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">{order.orderNumber}</h2>
              <p className="text-muted">
                {pieces(order.pieces)}
                {cancelled || isBack ? '' : `, back on ${dayText(order.delivery.day, false)}`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {isForSameDay(order) ? <SameDayMark /> : null}
              <OrderBadge order={order} />
            </div>
          </div>
          {cancelled ? (
            <p className="note-bad mt-3 text-sm font-bold">
              This order is cancelled. {order.money.notChecked > 0 ? 'We are still checking your bKash payment. Once we have found it, we will refund it.' : order.money.paid > 0 ? 'Your payment will be refunded.' : 'No payment is required.'}{order.cancelReason ? ` Reason: “${order.cancelReason}”` : ''}
            </p>
          ) : (
            <>
              <div className="my-4">
                <OrderTrack status={order.status} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <VisitCard visit={order.pickup} />
                <VisitCard visit={order.delivery} other={order.pickup} />
              </div>
            </>
          )}
          <StoppedWork order={order} onChanged={savedAt ? undefined : setOrder} />
          <MissedVisits order={order}>
            <button type="button" onClick={() => setMoving(true)} className={`${mainButton} mt-3`}>
              Choose a new time
            </button>
          </MissedVisits>
          {isWithUs && !order.stopped && !order.canCancel ? <CallToCancel paysTrips={order.deliveryCharge > 0} /> : null}
          <div className="mt-5 flex flex-wrap gap-3">
            {(order.canMovePickup || order.canMoveDelivery) && !needsNewTime(order) ? (
              <button type="button" onClick={() => setMoving(true)} className={plainButton}>
                Change time or address
              </button>
            ) : null}
            <OrderCancelPanel order={order} onCancelled={() => void load()} />
            <Link href={`/customer/orders/new?reorder=${order.id}`} className={plainButton}>
              <RefreshCw className="h-4 w-4" aria-hidden />
              Book again
            </Link>
          </div>
        </section>
        </div>

        <section className={card}>
          <h2 className="heading">Clothes</h2>
          <ItemLines items={order.items} />
          <CountLine order={order} />
          <MissingPieces order={order} />
          <PieceNotes order={order} only="rest" onChanged={savedAt ? undefined : setOrder} />
          {order.waitingPieces > 0 ? (
            <p className="note-warn mt-3 text-sm">
              {`Your bag contained ${order.waitingPieces} more than we counted at the door. We will call you before doing anything with the extra items.`}
            </p>
          ) : null}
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
        </section>

        {cancelled && order.money.paid === 0 ? null : (
          <PaymentPanel order={order}>
            <BkashForm order={order} onPaid={setOrder} />
          </PaymentPanel>
        )}

        <ReportPanel order={order} />
        {isBack ? <OrderReviewPanel order={order} /> : null}
      </div>

      <div className="contents lg:block lg:space-y-6">
        {onTheRoad ? (
          <div className="max-lg:-order-3">
            <LiveLocationPanel title="Delivery man’s location" location={live.location} path={live.path} state={live.state} error={live.error} />
          </div>
        ) : null}
        <section className={card}>
          <TrackingTimeline events={tracking} />
        </section>
      </div>

      {moving ? <MoveVisits order={order} onMoved={() => void load()} onClose={() => setMoving(false)} /> : null}
    </div>
  )
}
