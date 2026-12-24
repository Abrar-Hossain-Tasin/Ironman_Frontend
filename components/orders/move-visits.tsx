'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { AddressChoice } from '@/components/orders/address-choice'
import { firstVisit, isPossible, useDays, VisitPicker, type VisitTime } from '@/components/orders/visit-picker'
import { Dialog, ReasonField } from '@/components/ui/form'
import { Skeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { addDays, dayText } from '@/lib/days'
import { pieceCount } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import type { AddressResponse, CustomerDetailResponse, OrderResponse, StopResponse } from '@/types'

type MoveVisitsProps = {
  order: OrderResponse
  /** The office writes down why. */
  forOffice?: boolean
  onMoved: (order: OrderResponse) => void
  onClose: () => void
}

function timeOf(visit: StopResponse): VisitTime & { startsAt: string } {
  return { day: visit.day, windowId: visit.windowId, startsAt: visit.startsAt }
}

/** Another time or address for the pickup, the return or both. What cannot be changed any more is not shown. */
export function MoveVisits({ order, forOffice = false, onMoved, onClose }: MoveVisitsProps) {
  const [addresses, setAddresses] = useState<AddressResponse[]>([])
  const [pickup, setPickup] = useState<VisitTime>(timeOf(order.pickup))
  const [back, setBack] = useState<VisitTime>(timeOf(order.delivery))
  const [pickupAddressId, setPickupAddressId] = useState('')
  const [returnAddressId, setReturnAddressId] = useState('')
  const [reason, setReason] = useState('')
  const { days, error, later } = useDays()
  const { busy, run } = useAction()

  useEffect(() => {
    const load = forOffice
      ? apiFetch<CustomerDetailResponse>(`/admin/customers/${order.customer.id}`).then((customer) => customer.addresses)
      : apiFetch<AddressResponse[]>('/users/me/addresses')
    // Without the addresses the time can still be moved
    load.then(setAddresses, () => {})
  }, [forOffice, order.customer.id])

  const isPlanned = (visit: VisitTime, stop: StopResponse) => visit.day === stop.day && visit.windowId === stop.windowId
  const earliestReturn = addDays(pickup.day, order.serviceDays)
  const tooEarly = order.canMovePickup && back.day < earliestReturn
  const count = pieceCount(order)

  /** A later pickup can push the return. Then the next possible time is filled in, and the person sees it. */
  function choosePickup(next: VisitTime) {
    setPickup(next)
    const earliest = addDays(next.day, order.serviceDays)
    if (days && back.day < earliest && !isPossible(days, back, earliest, count)) setBack(firstVisit(days, earliest, count) ?? back)
  }

  /** Only what is different. Null: nothing. */
  function change(visit: VisitTime, stop: StopResponse, addressId: string) {
    const sameTime = isPlanned(visit, stop)
    if (sameTime && !addressId) return null
    return { ...(sameTime ? {} : { day: visit.day, windowId: visit.windowId }), addressId: addressId || null }
  }
  const newPickup = order.canMovePickup ? change(pickup, order.pickup, pickupAddressId) : null
  const newReturn = order.canMoveDelivery ? change(back, order.delivery, returnAddressId) : null

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onMoved(
        await apiFetch<OrderResponse>(`/orders/${order.id}/reschedule`, {
          method: 'PATCH',
          body: { pickup: newPickup, delivery: newReturn, reason: reason.trim() || null }
        })
      )
      onClose()
    }, 'Changed')
  }

  return (
    <Dialog title="Change time or address" save={busy ? 'Saving…' : 'Save'} busy={busy || (!newPickup && !newReturn) || tooEarly} onSubmit={save} onClose={onClose}>
      {error ? <p className="font-semibold text-ironman-red">{error}</p> : null}
      {!days ? <Skeleton className="h-40 w-full" /> : null}
      {days && order.canMovePickup ? (
        <>
          <VisitPicker title="Pickup" days={days} value={pickup} onChange={choosePickup} from={order.pickup.day} planned={timeOf(order.pickup)} later={later} />
          {addresses.length > 1 ? (
            <AddressChoice title="Collect from another address (optional)" addresses={addresses} selectedId={pickupAddressId} onSelect={(id) => setPickupAddressId(id === pickupAddressId ? '' : id)} />
          ) : null}
        </>
      ) : null}
      {days && order.canMoveDelivery ? (
        <>
          <VisitPicker
            title="Return"
            days={days}
            value={back}
            onChange={setBack}
            from={earliestReturn > order.delivery.day ? earliestReturn : order.delivery.day}
            forPieces={count}
            planned={timeOf(order.delivery)}
            later={later}
          />
          {tooEarly ? <p className="text-sm font-semibold text-ironman-red">The work needs time. Please choose a return from {dayText(earliestReturn)} on.</p> : null}
          {addresses.length > 1 ? (
            <AddressChoice title="Bring back to another address (optional)" addresses={addresses} selectedId={returnAddressId} onSelect={(id) => setReturnAddressId(id === returnAddressId ? '' : id)} />
          ) : null}
        </>
      ) : null}
      {forOffice ? (
        <ReasonField value={reason} onChange={setReason} often={['The customer called', 'No delivery man at this time', 'We are late']} label="Reason, it stays in the history" />
      ) : null}
      <p className="text-sm text-gray-600">A visit can only be moved to a later time. The pickup can be changed until the delivery man is on the way.</p>
    </Dialog>
  )
}
