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
import { PieceNotes } from '@/components/orders/piece-notes'
import { PaymentPanel } from '@/components/orders/payment-panel'
import { StoppedWork } from '@/components/orders/stopped-work'
import { VisitCard } from '@/components/orders/visit-card'
import { LiveLocationPanel } from '@/components/tracking/live-location-panel'
import { mainButton, plainButton } from '@/components/ui/form'
import { SavedNote } from '@/components/ui/saved-note'
import { DetailSkeleton } from '@/components/ui/skeleton'
import { StatusBadge } from '@/components/ui/status-badge'
import { TrackingTimeline } from '@/components/ui/tracking-timeline'
import { apiFetch, endpoints } from '@/lib/api'
import { dayText } from '@/lib/days'
import { keptOrder } from '@/lib/my-orders'
import { useAuthStore } from '@/lib/auth-store'
import { inWork, isOnTheRoad, needsNewTime, pieces } from '@/lib/orders'
import { useOrderLiveLocation } from '@/lib/use-live-location'
import { useRefresh } from '@/lib/use-refresh'
import { localPhone } from '@/lib/utils'
import type { OrderResponse, ShopNumbersResponse, TrackingEvent } from '@/types'

const card = 'rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft'

/** The office stops the work, because the shop has to put down the iron at once. */
function CallToCancel() {
  const [phone, setPhone] = useState<string | null>(null)
  useEffect(() => {
    apiFetch<ShopNumbersResponse>(endpoints.shopNumbers).then((numbers) => setPhone(numbers.shopPhone), () => {})
  }, [])
  return (
    <p className="mt-3 text-sm text-gray-700">
      Do you want to cancel now? Please call us{phone ? ': ' : '. '}
      {phone ? (
        <a href={`tel:${phone}`} className="font-semibold text-ironman-red">
          {localPhone(phone)}
        </a>
      ) : null}
      {phone ? '. ' : ''}You pay only for what is finished, and you see the cost before you say yes.
    </p>
  )
}

export function CustomerOrderDetail({ id }: { id: string }) {
  const [order, setOrder] = useState<OrderResponse | null>(null)
  const [tracking, setTracking] = useState<TrackingEvent[]>([])
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const userId = useAuthStore((state) => state.user?.id)
  const [error, setError] = useState<string | null>(null)
  const [moving, setMoving] = useState(false)
  const onTheRoad = Boolean(order && isOnTheRoad(order))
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
      setError(err instanceof Error ? err.message : 'The order could not be loaded.')
    }
  }, [id, userId])

  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 30, !moving)

  if (!order) return error ? <p className={`${card} font-semibold text-ironman-red`}>{error}</p> : <DetailSkeleton />

  const cancelled = order.status === 'cancelled'
  const isBack = order.status === 'delivered' || order.status === 'closed'
  const isWithUs = inWork.includes(order.status)

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-6">
        <SavedNote savedAt={savedAt} />
        <section className={card}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-ironman-navy">{order.orderNumber}</h2>
              <p className="mt-1 text-gray-700">
                {pieces(order.pieces)}
                {cancelled || isBack ? '' : `, back on ${dayText(order.promisedDay, false)}`}
              </p>
            </div>
            <StatusBadge status={order.status} />
          </div>
          {cancelled ? (
            <p className="mt-3 rounded-lg bg-ironman-red-50 px-3 py-2 text-sm font-semibold text-ironman-navy">
              This order is cancelled. {order.money.paid > 0 ? 'You get your money back.' : 'Nothing has to be paid.'}{order.cancelReason ? ` Reason: ${order.cancelReason}` : ''}
            </p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <VisitCard visit={order.pickup} />
              <VisitCard visit={order.delivery} />
            </div>
          )}
          <StoppedWork order={order} onChanged={savedAt ? undefined : setOrder} />
          <MissedVisits order={order}>
            <button type="button" onClick={() => setMoving(true)} className={`${mainButton} mt-3`}>
              Choose a new time
            </button>
          </MissedVisits>
          {isWithUs && !order.stopped && !order.canCancel ? <CallToCancel /> : null}
          <div className="mt-4 flex flex-wrap gap-2">
            {(order.canMovePickup || order.canMoveDelivery) && !needsNewTime(order) ? (
              <button type="button" onClick={() => setMoving(true)} className={plainButton}>
                Change time or address
              </button>
            ) : null}
            <OrderCancelPanel order={order} onCancelled={() => void load()} />
            <Link href={`/customer/orders/new?reorder=${order.id}`} className={`${plainButton} inline-flex items-center gap-2`}>
              <RefreshCw className="h-4 w-4" aria-hidden />
              Book again
            </Link>
          </div>
        </section>

        <section className={card}>
          <h2 className="font-bold text-ironman-navy">Clothes</h2>
          <ItemLines items={order.items} />
          <CountLine order={order} />
          <MissingPieces order={order} />
          <PieceNotes order={order} onChanged={savedAt ? undefined : setOrder} />
          {order.waitingPieces > 0 ? (
            <p className="mt-2 rounded-lg bg-yellow-50 px-3 py-2 text-sm text-gray-700">
              In your bag {order.waitingPieces === 1 ? 'was 1 piece' : `were ${order.waitingPieces} pieces`} more than we counted at the door. We call you before we do anything with {order.waitingPieces === 1 ? 'it' : 'them'}.
            </p>
          ) : null}
          {order.specialInstructions ? <p className="mt-2 rounded-lg bg-ironman-navy-50 px-3 py-2 text-sm text-gray-700">“{order.specialInstructions}”</p> : null}
          <div className="mt-4">
            <Bill
              services={order.servicesTotal}
              delivery={order.deliveryCharge}
              extraTrips={order.extraTripCharge}
              discount={order.discountAmount}
              couponCode={order.couponCode}
              credit={order.creditAmount}
              total={order.totalAmount}
            />
          </div>
        </section>

        {cancelled && order.money.paid === 0 ? null : (
          <PaymentPanel order={order}>
            <BkashForm order={order} onPaid={setOrder} />
          </PaymentPanel>
        )}

        <ReportPanel order={order} />
        {isBack ? <OrderReviewPanel order={order} token={null} /> : null}
      </div>

      <div className="space-y-6">
        {onTheRoad ? <LiveLocationPanel title="Where the delivery man is" location={live.location} path={live.path} state={live.state} error={live.error} /> : null}
        <section className={card}>
          <TrackingTimeline events={tracking} />
        </section>
      </div>

      {moving ? <MoveVisits order={order} onMoved={() => void load()} onClose={() => setMoving(false)} /> : null}
    </div>
  )
}
