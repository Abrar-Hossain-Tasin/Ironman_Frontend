'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { AddressChoice } from '@/components/orders/address-choice'
import { firstVisit, isPossible, useDays, VisitPicker, type VisitTime } from '@/components/orders/visit-picker'
import { Dialog, ReasonField } from '@/components/ui/form'
import { Skeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { addDays, dayText, today } from '@/lib/days'
import { isMissed } from '@/lib/orders'

import { useAction } from '@/lib/use-action'
import { formatBdt } from '@/lib/utils'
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
  const [chosenPickup, setPickup] = useState<VisitTime | null>(null)
  const [chosenBack, setBack] = useState<VisitTime | null>(null)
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

  const count = order.pieces
  // After a missed visit there is one more, and it can be at any time from now on
  const pickupAgain = order.canMovePickup && isMissed(order.pickup)
  const returnAgain = order.canMoveDelivery && (isMissed(order.delivery) || order.restNeedsTime)
  const pickup = chosenPickup ?? (pickupAgain && days ? firstVisit(days, today()) : null) ?? timeOf(order.pickup)
  const earliestReturn = order.canMovePickup ? addDays(pickup.day, order.serviceDays) : today()
  const back = chosenBack ?? returnFor(earliestReturn, timeOf(order.delivery), returnAgain)
  const tooEarly = order.canMovePickup && back.day < earliestReturn
  const cost = (pickupAgain ? order.nextPickupCost : 0) + (returnAgain ? order.nextDeliveryCost : 0)

  /** A later pickup can push the return. Then the next possible time is filled in, and the person sees it. */
  function returnFor(earliest: string, wish: VisitTime, again = false) {
    if (!days || (!again && wish.day >= earliest)) return wish
    return isPossible(days, wish, earliest, count) ? wish : (firstVisit(days, earliest, count) ?? wish)
  }

  function choosePickup(next: VisitTime) {
    setPickup(next)
    if (chosenBack) setBack(returnFor(addDays(next.day, order.serviceDays), chosenBack))
  }

  /** Only what is different. Null: nothing. */
  function change(visit: VisitTime, stop: StopResponse, addressId: string) {
    if (stop.kind === 'pickup' ? isMissed(stop) : returnAgain) {
      return { day: visit.day, windowId: visit.windowId, addressId: addressId || null, cost: stop.kind === 'pickup' ? order.nextPickupCost : order.nextDeliveryCost }
    }
    const sameTime = visit.day === stop.day && visit.windowId === stop.windowId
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
    <Dialog title={pickupAgain || returnAgain ? 'Choose a new time' : 'Change time or address'} save={busy ? 'Saving…' : cost > 0 ? `Save, ${formatBdt(cost)} more` : 'Save'} busy={busy || !days || (!newPickup && !newReturn) || tooEarly} onSubmit={save} onClose={onClose}>
      {error ? <p className="font-semibold text-ironman-red">{error}</p> : null}
      {!days ? <Skeleton className="h-40 w-full" /> : null}
      {days && order.canMovePickup ? (
        <>
          <VisitPicker title="Pickup" days={days} value={pickup} onChange={choosePickup} from={pickupAgain ? today() : order.pickup.day} planned={pickupAgain ? undefined : timeOf(order.pickup)} later={later} />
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
            from={returnAgain || earliestReturn > order.delivery.day ? earliestReturn : order.delivery.day}
            forPieces={count}
            planned={returnAgain ? undefined : timeOf(order.delivery)}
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
      {cost > 0 ? <p className="font-semibold text-ironman-navy">Nobody was home twice, so one more trip costs {formatBdt(cost)}.</p> : null}
      {pickupAgain || returnAgain ? null : (
        <p className="text-sm text-gray-600">A visit can only be moved to a later time. The pickup can be changed until the delivery man is on the way.</p>
      )}
    </Dialog>
  )
}
