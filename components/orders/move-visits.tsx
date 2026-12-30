'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { AddressEditor, addressText } from '@/components/customer/address-editor'
import { AddressChoice } from '@/components/orders/address-choice'
import { SameDayChoice } from '@/components/orders/same-day'
import { firstVisit, isPossible, useDays, VisitPicker, type VisitTime } from '@/components/orders/visit-picker'
import { Choice } from '@/components/ui/choice'
import { Dialog, ReasonField } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { Skeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { addDays, dayText, isOver, today } from '@/lib/days'
import { isMissed, isOpenVisit, visitInside } from '@/lib/orders'
import { isForSameDay, normalTotal, pickupsFor, returnsOn, withoutOrder } from '@/lib/same-day'
import { toast } from '@/lib/toast'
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
  const [adding, setAdding] = useState<((id: string) => void) | null>(null)
  const [chosenPickup, setPickup] = useState<VisitTime | null>(null)
  const [chosenBack, setBack] = useState<VisitTime | null>(null)
  const [pickupAddressId, setPickupAddressId] = useState('')
  const [returnAddressId, setReturnAddressId] = useState('')
  const [staysAsBefore, setStaysAsBefore] = useState(false)
  const [staysFast, setStaysFast] = useState(true)
  const [laterFor, setLaterFor] = useState<'shop' | 'customer'>('shop')
  const [isFree, setIsFree] = useState(false)
  const [reason, setReason] = useState('')
  const { days: allDays, error, later, reload } = useDays()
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

  // Promised for the same day. Before the pickup both visits stay on one day, or it becomes a normal order without the extra price
  const promise = isForSameDay(order) ? order.sameDay : null
  const isCollected = order.pickup.state === 'done'
  const fitsTogether = order.canMovePickup || Boolean(promise && !isCollected)
  const hours = promise && !isCollected && staysFast ? promise.hours : null
  const days = allDays && promise ? withoutOrder(allDays, order, [order.pickup, order.delivery].filter(isOpenVisit)) : allDays
  const fastDays = days && promise?.hours ? pickupsFor(days, count, promise.hours, today()) : null
  const pickupDays = hours ? fastDays : days

  const pickup = chosenPickup ?? (pickupAgain && pickupDays ? firstVisit(pickupDays, today()) : null) ?? timeOf(order.pickup)
  const earliestReturn = earliestAfter(pickup)
  const returnDays = returnDaysAfter(pickup)
  const back = chosenBack ?? returnAfter(pickup, timeOf(order.delivery), returnAgain)
  // The new return can lie behind the days that are loaded
  const needsMore = Boolean(days && later && fitsTogether && !hours && !isPossible(days, back, earliestReturn, count))
  useEffect(() => {
    if (needsMore) later?.()
    // "later" is another function each time
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsMore])
  const tooEarly = fitsTogether && back.day < earliestReturn
  const noReturn = Boolean(hours && returnDays && !returnDays[0]?.windows.some((window) => window.id === back.windowId))
  const usualCost = (pickupAgain ? order.nextPickupCost : 0) + (returnAgain ? order.nextDeliveryCost : 0)
  const cost = isFree ? 0 : usualCost

  // Before the pickup a normal return takes the extra price off
  const goesNormal = Boolean(promise && !isCollected && !staysFast)

  // After the pickup a later day takes the extra price off, unless the customer wants it or was not there
  const comesLater = Boolean(promise?.charge) && isCollected && back.day > order.delivery.day
  const wasInTime = isMissed(order.delivery) ? !order.delivery.shopAtFault : isOpenVisit(order.delivery) && !isOver(order.delivery)
  const asksWhy = comesLater && wasInTime && forOffice && !isMissed(order.delivery)

  function earliestAfter(from: VisitTime) {
    return fitsTogether ? addDays(from.day, hours ? 0 : order.serviceDays) : today()
  }

  function returnDaysAfter(from: VisitTime) {
    if (!days || !hours) return days
    const day = days.find((one) => one.day === from.day)
    return day ? [returnsOn(day, day.windows.find((one) => one.id === from.windowId)?.endsAt ?? order.pickup.endsAt, hours)] : []
  }

  /** A later pickup can push the return. Then the next possible time is filled in, and the person sees it. */
  function returnAfter(from: VisitTime, wish: VisitTime, again = false) {
    const possible = returnDaysAfter(from)
    const earliest = earliestAfter(from)
    const wished = hours ? { ...wish, day: from.day } : wish
    if (!possible || (!hours && !again && wish.day >= earliest)) return wish
    return isPossible(possible, wished, earliest, count) ? wished : (firstVisit(possible, earliest, count) ?? wished)
  }

  function choosePickup(next: VisitTime) {
    setPickup(next)
    if (chosenBack) setBack(returnAfter(next, chosenBack))
  }

  const returnMoves = back.day !== order.delivery.day || back.windowId !== order.delivery.windowId

  /** Only what is different. Null: nothing. */
  function change(visit: VisitTime, stop: StopResponse, addressId: string) {
    if (stop.kind === 'pickup' ? isMissed(stop) : returnAgain) {
      return { day: visit.day, windowId: visit.windowId, addressId: addressId || null, ...(isFree ? { cost: 0, free: true } : { cost: stop.kind === 'pickup' ? order.nextPickupCost : order.nextDeliveryCost }) }
    }
    const sameTime = visit.day === stop.day && visit.windowId === stop.windowId
    if (sameTime && !addressId) return null
    return { ...(sameTime ? {} : { day: visit.day, windowId: visit.windowId }), addressId: addressId || null }
  }
  const newPickup = order.canMovePickup ? change(pickup, order.pickup, pickupAddressId) : null
  // Whoever moves the pickup to another door wants the clothes back there too, unless both doors were different before
  const wasSamePlace = Boolean(order.pickup.place && order.delivery.place && addressText(order.pickup.place) === addressText(order.delivery.place))
  const newPlace = order.canMovePickup && order.canMoveDelivery && wasSamePlace ? addresses.find((address) => address.id === pickupAddressId) : undefined
  const newReturn = order.canMoveDelivery ? change(back, order.delivery, returnAddressId || (newPlace && !staysAsBefore ? newPlace.id : '')) : null

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const next = await apiFetch<OrderResponse>(`/orders/${order.id}/reschedule`, {
        method: 'PATCH',
        body: { pickup: newPickup, delivery: newReturn, reason: reason.trim() || null, customersWish: asksWhy ? laterFor === 'customer' : null }
      })
      onMoved(next)
      onClose()
      // The usual man of the new day and area gets it. If the office had chosen somebody else, it has to know
      const others = (forOffice ? ([[next.pickup, order.pickup, 'Pickup'], [next.delivery, order.delivery, 'Return']] as const) : [])
        .filter(([now, was]) => was.deliveryManId && now.deliveryManId !== was.deliveryManId)
        .map(([now, was, name]) => (now.deliveryMan ? `${name}: now ${now.deliveryMan} comes, not ${was.deliveryMan}.` : `${name}: nobody comes now, before it was ${was.deliveryMan}.`))
      // One message: a second one would lie on top of it
      if (others.length) toast.warning(`Changed. ${others.join(' ')}`)
      else toast.success(newPickup && newReturn ? `Changed. Pickup ${visitInside(next.pickup)}, return ${visitInside(next.delivery)}` : 'Changed')
    })
  }

  // One box at a time. What was chosen here stays
  if (adding) {
    return (
      <AddressEditor
        first={addresses.length === 0}
        path={forOffice ? `/admin/customers/${order.customer.id}/addresses` : undefined}
        onSaved={(address) => {
          setAddresses((old) => [...old, address])
          adding(address.id)
        }}
        onClose={() => setAdding(null)}
      />
    )
  }

  return (
    <Dialog title={pickupAgain || returnAgain ? 'Choose a new time' : 'Change time or address'} save={busy ? 'Saving…' : cost > 0 ? `Save (additional ${formatBdt(cost)})` : 'Save'} busy={busy || !days || (!newPickup && !newReturn) || tooEarly || noReturn} onSubmit={save} onClose={onClose}>
      {error ? <LoadError text={error} onRetry={reload} /> : null}
      {!days && !error ? <Skeleton className="h-40 w-full" /> : null}
      {days && promise && !isCollected ? (
        <SameDayChoice
          days={order.serviceDays}
          hours={promise.hours}
          extra={promise.charge}
          chosen={staysFast}
          onChoose={(fast) => {
            setStaysFast(fast)
            setBack(null)
          }}
          whyNot={null}
        />
      ) : null}
      {days && goesNormal ? (
        <p className="font-bold" role="status">
          <span>{`The order then costs ${formatBdt(normalTotal(order))}, not ${formatBdt(order.totalAmount)}.`}</span> <span className="font-normal">You cannot change it back to the same day later.</span>
        </p>
      ) : null}
      {pickupDays && order.canMovePickup ? (
        <>
          <VisitPicker title="Pickup" days={pickupDays} value={pickup} onChange={choosePickup} from={pickupAgain ? today() : order.pickup.day} planned={pickupAgain ? undefined : timeOf(order.pickup)} later={later} />
          <AddressChoice title="Collect from another address (optional)" addresses={addresses} selectedId={pickupAddressId} onSelect={(id) => setPickupAddressId(id === pickupAddressId ? '' : id)} onAdd={() => setAdding(() => setPickupAddressId)} />
        </>
      ) : null}
      {returnDays && order.canMoveDelivery ? (
        <>
          <VisitPicker
            title="Return"
            days={returnDays}
            value={back}
            onChange={setBack}
            from={returnAgain || earliestReturn > order.delivery.day ? earliestReturn : order.delivery.day}
            forPieces={count}
            planned={returnAgain ? undefined : timeOf(order.delivery)}
            later={hours ? null : later}
          />
          {!returnAgain && !chosenBack && returnMoves ? (
            <p className="note-warn text-sm font-bold" role="status">
              The return moves too, because the work needs its time: {dayText(back.day)}.
            </p>
          ) : null}
          {tooEarly ? <p className="note-warn text-sm font-bold">The work needs some time. Please choose a return date from {dayText(earliestReturn)} onwards.</p> : null}
          {noReturn ? <p className="note-warn text-sm font-bold">There is no later return on this day. Please choose another pickup, or a normal return.</p> : null}
          {comesLater && !asksWhy ? (
            <p className="font-bold">
              {!wasInTime
                ? `We did not bring the clothes back in time, so the extra price of ${formatBdt(promise!.charge)} for the same day goes off.`
                : isMissed(order.delivery)
                  ? `The delivery man was there in time, so the extra price of ${formatBdt(promise!.charge)} for the same day stays.`
                  : `You choose a later day, so the extra price of ${formatBdt(promise!.charge)} for the same day stays.`}
            </p>
          ) : null}
          {asksWhy ? (
            <Choice
              label={`Why does it come later? It is about the extra price of ${formatBdt(promise!.charge)} for the same day.`}
              options={[
                ['shop', 'Because of us: the extra price goes off'],
                ['customer', 'The customer wants it later: the extra price stays']
              ]}
              chosen={[laterFor]}
              onChoose={setLaterFor}
            />
          ) : null}
          {newPlace && order.delivery.place ? (
            <Choice
              label="Where shall we bring the clothes back?"
              options={[
                ['new', `To the new address: ${addressText(newPlace)}`],
                ['before', `As before: ${addressText(order.delivery.place)}`]
              ]}
              chosen={returnAddressId ? [] : [staysAsBefore ? 'before' : 'new']}
              onChoose={(place) => {
                setStaysAsBefore(place === 'before')
                setReturnAddressId('')
              }}
            />
          ) : null}
          <AddressChoice title="Return to another address (optional)" addresses={addresses} selectedId={returnAddressId} onSelect={(id) => setReturnAddressId(id === returnAddressId ? '' : id)} onAdd={() => setAdding(() => setReturnAddressId)} />
        </>
      ) : null}
      {forOffice && ([[newPickup, order.pickup], [newReturn, order.delivery]] as const).some(([change, visit]) => change && visit.deliveryManId && (change.addressId || (change.day ?? visit.day) !== visit.day)) ? (
        <p className="note-warn text-sm" role="status">
          On another day or in another area the usual delivery man comes. If you have chosen somebody else for this visit, choose the person again afterwards.
        </p>
      ) : null}
      {forOffice ? (
        <ReasonField value={reason} onChange={setReason} often={['The customer called', 'No delivery man at this time', 'We are late']} label="Reason (kept in the history)" />
      ) : null}
      {usualCost > 0 ? <p className={isFree ? 'text-muted line-through' : 'font-bold'}>Nobody was home on two visits, so another visit costs {formatBdt(usualCost)}.</p> : null}
      {usualCost > 0 && forOffice ? (
        <label className="tap-target flex items-center gap-3 font-bold">
          <input type="checkbox" checked={isFree} onChange={(event) => setIsFree(event.target.checked)} />
          This visit is free for the customer
        </label>
      ) : null}
      {pickupAgain || returnAgain ? null : (
        <p className="text-sm text-muted">{order.canMovePickup ? 'Visits can only be moved to a later time. You can change the pickup until the delivery man is on the way.' : 'The return can only be moved to a later time, until the parcel leaves the shop.'}</p>
      )}
    </Dialog>
  )
}
