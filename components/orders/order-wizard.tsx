'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, Loader2, RotateCcw } from 'lucide-react'
import { ErrorHere } from '@/components/ui/error-here'
import { clearError, clearMessages, toast } from '@/lib/toast'
import { AddressEditor } from '@/components/customer/address-editor'
import { AddressChoice } from '@/components/orders/address-choice'
import { BookingPieces, type CartLine } from '@/components/orders/booking-pieces'
import { BookingReview } from '@/components/orders/booking-review'
import { SameDayChoice } from '@/components/orders/same-day'
import { firstVisit, isPossible, useDays, VisitPicker, type VisitTime } from '@/components/orders/visit-picker'
import { mainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { DetailSkeleton } from '@/components/ui/skeleton'
import { ApiError, apiFetch, endpoints, hadNoAnswer } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { dropDraft, keepDraft, noteBooked, readDraft } from '@/lib/cart'
import { addDays, today } from '@/lib/days'
import { orderPage } from '@/lib/menu'
import { pieces } from '@/lib/orders'
import { billOf, couponDiscount, sameDayCharge, servicesTotal } from '@/lib/price-rule'
import { hoursOf, pickupsFor, returnsOn } from '@/lib/same-day'
import { useAction } from '@/lib/use-action'
import { useSmallEnough } from '@/lib/use-small-enough'
import { cn, formatBdt, newId } from '@/lib/utils'
import type {
  AddressResponse,
  ClothingType,
  CouponResponse,
  OrderResponse,
  PaymentMethod,
  PricingCell,
  QuoteResponse,
  ServiceCategory,
  ShopNumbersResponse,
  StopResponse
} from '@/types'

const steps = ['Clothes', 'Address', 'Time', 'Review'] as const
const CHECK = steps.length

/** How the backend begins its answer when only the amount of the work is in the way of a coupon. */
const TOO_SMALL = 'Minimum order amount for this coupon'

type Catalog = {
  addresses: AddressResponse[]
  categories: ServiceCategory[]
  clothingTypes: ClothingType[]
  pricing: PricingCell[]
  numbers: ShopNumbersResponse
  coupons: CouponResponse[]
}

/** Somebody on the phone. The office books for them. */
type Caller = { id: string; addresses: AddressResponse[]; again: OrderResponse | null }

async function loadCatalog(caller?: Caller): Promise<Catalog> {
  const [addresses, categories, clothingTypes, pricing, numbers, coupons] = await Promise.all([
    caller ? caller.addresses : apiFetch<AddressResponse[]>('/users/me/addresses'),
    apiFetch<ServiceCategory[]>(endpoints.categories),
    apiFetch<ClothingType[]>(endpoints.clothingTypes),
    apiFetch<PricingCell[]>(endpoints.pricing),
    apiFetch<ShopNumbersResponse>(endpoints.shopNumbers),
    // Nobody has to miss a booking because of an offer
    caller ? [] : apiFetch<CouponResponse[]>('/coupons/active').catch(() => [])
  ])
  return { addresses, categories, clothingTypes, pricing, numbers, coupons }
}

type OrderWizardProps = {
  caller?: Caller
  /** Without it the page of the order opens. */
  onBooked?: (order: OrderResponse) => void
}

/** A booking in four steps. The total stands on every one of them. */
export function OrderWizard({ caller, onBooked }: OrderWizardProps) {
  const reorderOrderId = useSearchParams().get('reorder')
  const user = useAuthStore((state) => state.user)
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [again, setAgain] = useState<OrderResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [asked, setAsked] = useState(0)
  const reload = () => setAsked((times) => times + 1)

  // The caller stays the same as long as this is open
  const [person] = useState(caller)
  useEffect(() => {
    let old = false
    Promise.all([loadCatalog(person), person ? person.again : reorderOrderId ? apiFetch<OrderResponse>(`/orders/${reorderOrderId}`) : null])
      .then(([next, order]) => {
        if (old) return
        setAgain(order)
        setCatalog(next)
        setError(null)
      })
      .catch((err) => !old && setError(err instanceof Error ? err.message : 'The price list could not be loaded.'))
    return () => {
      old = true
    }
  }, [reorderOrderId, person, asked])

  if (error) return <LoadError text={error} onRetry={reload} />
  if (!catalog || !user) return <DetailSkeleton />
  return <Booking userId={person?.id ?? user.id} caller={person} catalog={catalog} again={again} onCatalog={setCatalog} onBooked={onBooked} />
}

/** The lines of an old order that the shop still offers. */
function linesOf(order: OrderResponse, pricing: PricingCell[]): CartLine[] {
  return order.items
    .filter((item) => pricing.some((cell) => cell.clothingTypeId === item.clothingTypeId && cell.serviceCategoryId === item.serviceCategoryId))
    .map((item) => ({
      key: item.id,
      clothingTypeId: item.clothingTypeId,
      serviceCategoryId: item.serviceCategoryId,
      quantity: item.quantity || item.pieces || 1, // 0: it was only given at the door
      finish: item.finish,
      notes: item.notes ?? ''
    }))
}

/** The address of the last time, if it is still in the address book. */
function sameAddress(addresses: AddressResponse[], visit?: StopResponse) {
  return addresses.find((address) => address.addressLine1 === visit?.place?.addressLine1 && address.areaId === visit.place.areaId)?.id
}

/** So many steps of this booking lie behind this one in the history. */
const stepsBehind = () => Number(window.history.state?.steps) || 0

/** The page of the order takes the place of the first step. Otherwise "Back" would open the booking again, filled, and somebody books twice. */
function leaveTheSteps() {
  const steps = stepsBehind()
  if (!steps) return Promise.resolve()
  return new Promise<void>((resolve) => {
    const go = () => {
      window.removeEventListener('popstate', go)
      window.clearTimeout(timer)
      // The page has to read the new address first
      window.setTimeout(resolve, 0)
    }
    const timer = window.setTimeout(go, 1000)
    window.addEventListener('popstate', go)
    window.history.go(-steps)
  })
}

type BookingProps = OrderWizardProps & { userId: string; catalog: Catalog; again: OrderResponse | null; onCatalog: (catalog: Catalog) => void }

function Booking({ userId, caller, catalog, again, onCatalog, onBooked }: BookingProps) {
  const router = useRouter()
  const office = caller ? `/admin/customers/${caller.id}` : null
  const { addresses, categories, clothingTypes, pricing, numbers, coupons } = catalog
  const [draft] = useState(() => (again ? {} : readDraft(userId)))
  const known = (id?: string) => (addresses.some((address) => address.id === id) ? id! : '')

  const [lines, setLines] = useState<CartLine[]>(() => (again ? linesOf(again, pricing) : (draft.lines ?? [])))
  const lastPickup = sameAddress(addresses, again?.pickup)
  const lastReturn = sameAddress(addresses, again?.delivery)
  // The last order again needs two taps: everything is chosen, only the last button is left
  const [firstStep] = useState(again && lines.length && addresses.length ? CHECK : 1)
  const [pickupAddressId, setPickupAddressId] = useState(
    () => lastPickup || known(draft.pickupAddressId) || (addresses.find((address) => address.defaultAddress) ?? addresses[0])?.id || ''
  )
  const [returnAddressId, setReturnAddressId] = useState(() => (lastReturn && lastReturn !== lastPickup ? lastReturn : known(draft.returnAddressId)))
  const [pickup, setPickup] = useState<VisitTime | null>(draft.pickup ?? null)
  const [back, setBack] = useState<VisitTime | null>(draft.back ?? null)
  // Not taken over from an old order: the higher price has to be chosen every time
  const [wantsSameDay, setWantsSameDay] = useState(draft.sameDay ?? false)
  /** The times that somebody has seen and wanted. If one of them is full by now, another one is only a proposal. */
  const [agreed, setAgreed] = useState<{ pickup: VisitTime; back: VisitTime } | null>(draft.pickup && draft.back ? { pickup: draft.pickup, back: draft.back } : null)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(again?.paymentMethod ?? draft.paymentMethod ?? 'cod')
  const [specialInstructions, setSpecialInstructions] = useState(again?.specialInstructions ?? draft.specialInstructions ?? '')
  const [couponCode, setCouponCode] = useState<string | null>(draft.couponCode ?? null)
  const [bookingKey] = useState(() => draft.bookingKey ?? newId())
  const [useCredit, setUseCredit] = useState(true)
  const [newAddressFor, setNewAddressFor] = useState<'pickup' | 'return' | null>(null)
  const { days, error: daysError, later, reload: reloadDays } = useDays()
  const { busy, run } = useAction()
  const top = useRef<HTMLDivElement>(null)
  const [dock, isSmall] = useSmallEnough<HTMLDivElement>()
  const dockPlace = useRef<HTMLDivElement | null>(null)
  const place = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!again) return
    const gone = again.items.length - linesOf(again, pricing).length
    if (gone > 0) toast.warning(`${gone === 1 ? 'One line' : `${gone} lines`} of ${again.orderNumber} cannot be booked any more. Please look at the clothes.`)
    else toast.success(`Copied from ${again.orderNumber} at today’s prices. Please check the times.`)
    // Only once, when the page opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const isBooked = useRef(false)
  useEffect(() => {
    if (isBooked.current) return
    keepDraft({ userId, lines, pickupAddressId, returnAddressId, pickup, back, sameDay: wantsSameDay, paymentMethod, specialInstructions, couponCode, bookingKey })
  }, [userId, lines, pickupAddressId, returnAddressId, pickup, back, wantsSameDay, paymentMethod, specialInstructions, couponCode, bookingKey])

  // ── What it costs ──────────────────────────────────────────────────────────
  const priced = useMemo(
    () =>
      lines.flatMap((line) => {
        const cell = pricing.find((one) => one.clothingTypeId === line.clothingTypeId && one.serviceCategoryId === line.serviceCategoryId)
        return cell ? [{ ...line, clothingTypeName: cell.clothingTypeName, serviceCategoryName: cell.serviceCategoryName, unitPrice: cell.price, subtotal: cell.price * line.quantity }] : []
      }),
    [lines, pricing]
  )
  const count = priced.reduce((sum, line) => sum + line.quantity, 0)
  const services = servicesTotal(priced)

  // ── How soon ───────────────────────────────────────────────────────────────
  const work = categories.filter((category) => priced.some((line) => line.serviceCategoryId === category.id))
  const serviceDays = Math.max(0, ...work.map((category) => category.serviceDays))
  const hours = hoursOf(work)
  const fastDays = days && numbers.sameDay && hours ? pickupsFor(days, count, hours, today()) : null
  const firstFast = fastDays && firstVisit(fastDays, today())
  const isSameDay = wantsSameDay && Boolean(firstFast)
  const never = work.find((category) => !category.sameDayHours)
  const hasFastRoom = days && hours ? firstVisit(pickupsFor(days, 1, hours, today()), today()) : null
  const notFast = never ? `Not possible with ${never.name}` : fastDays && !firstFast ? (hasFastRoom ? 'Not possible for so many clothes' : 'Fully booked at the moment') : null

  const offer = coupons.find((coupon) => coupon.code === couponCode)
  const ownBill = billOf(services, { ...numbers, sameDay: isSameDay ? numbers.sameDay : null }, 0, offer ? couponDiscount(services, offer) : 0)
  // A coupon that was good stays, also while the order is too small for it. With other clothes it is tried again
  const wasGood = useRef(draft.couponCode ?? null)
  /** The last button was pressed, and it did not work. */
  const [notBooked, setNotBooked] = useState(false)
  /** No answer came, so the shop can have the booking all the same. The next tap opens it, and books nothing twice. */
  const [isOpen, setIsOpen] = useState(false)
  const [takesLong, setTakesLong] = useState(false)
  useEffect(() => {
    if (!busy) return
    const timer = window.setTimeout(() => setTakesLong(true), 5000)
    return () => {
      window.clearTimeout(timer)
      setTakesLong(false)
    }
  }, [busy])
  // With the message the bar can be too high to stay at the bottom of a small phone. Then it stands screens lower, and the screen goes there
  useEffect(() => {
    if (notBooked && !isSmall) dockPlace.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [notBooked, isSmall])
  // Said at the field of the coupon, until another one is tried
  const [couponNo, setCouponNo] = useState<string | null>(null)
  const [refusal, setRefusal] = useState<{ code: string; services: number; reason: string } | null>(null)
  const couponOff = refusal && refusal.code === couponCode && refusal.services === services ? refusal.reason : null
  const usedCoupon = couponOff ? null : couponCode
  const { quote, last, problem, checking, askAgain, forget } = useQuote(office ? `${office}/quote` : '/orders/quote', priced, usedCoupon, useCredit, isSameDay, (message) => {
    // Only a larger order can make it count again. One that is used, over or unknown stays so
    if (!couponCode || !message.startsWith(TOO_SMALL) || (!offer && wasGood.current !== couponCode)) {
      setCouponNo(message)
      setCouponCode(null)
      return
    }
    if (last && refusal?.code !== couponCode) toast.warning('Your coupon does not count at the moment. It is kept for you.')
    setRefusal({ code: couponCode, services, reason: message })
  })
  useEffect(() => {
    if (!quote || !usedCoupon) return
    wasGood.current = usedCoupon
    setRefusal(null)
  }, [quote, usedCoupon])
  const bill = quote
    ? { ...ownBill, services: quote.servicesTotal, delivery: quote.deliveryCharge, sameDay: quote.sameDayCharge, discount: quote.discountAmount, credit: quote.creditAmount, total: quote.total }
    : ownBill

  // ── When ───────────────────────────────────────────────────────────────────
  // The last days that can be booked have no return behind them
  const hasReturn = (day: string) => Boolean(days && firstVisit(days, addDays(day, serviceDays), count))
  const pickupDays = isSameDay ? fastDays : days && !later && hasReturn(today()) ? days.map((day) => (hasReturn(day.day) ? day : { ...day, open: false, note: 'No return after it yet' })) : days
  const wantedPickup = pickupDays && isPossible(pickupDays, pickup, today()) ? pickup : pickupDays && firstVisit(pickupDays, today(), 0, again?.pickup.windowId)
  const earliestReturn = wantedPickup ? addDays(wantedPickup.day, isSameDay ? 0 : serviceDays) : today()
  const pickupDay = days?.find((day) => day.day === wantedPickup?.day)
  const pickupEndsAt = pickupDay?.windows.find((window) => window.id === wantedPickup?.windowId)?.endsAt
  const returnDays = isSameDay ? (pickupDay && pickupEndsAt && hours ? [returnsOn(pickupDay, pickupEndsAt, hours)] : null) : days
  const wantedReturn = returnDays && isPossible(returnDays, back, earliestReturn, count) ? back : returnDays && firstVisit(returnDays, earliestReturn, count, again?.delivery.windowId)

  // The return can lie behind the days that are loaded
  const needsMore = Boolean(days && later && wantedPickup && !wantedReturn)
  useEffect(() => {
    if (needsMore) later?.()
    // "later" is another function each time
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsMore])

  const isSame = (one: VisitTime, other: VisitTime | null) => one.day === other?.day && one.windowId === other.windowId
  const wasMoved = Boolean(agreed && days && wantedPickup && wantedReturn && !(isSame(agreed.pickup, wantedPickup) && isSame(agreed.back, wantedReturn)))

  const missing: (string | null)[] = [
    count === 0 ? 'Please select at least one item.' : null,
    addresses.length === 0 || !pickupAddressId ? 'Please add a pickup address.' : null,
    !wantedPickup || !wantedReturn ? 'Please choose a pickup time and a return time.' : null
  ]

  // The step stands in the address, so the back button of the phone goes one step back and not out of the booking.
  // An old address cannot jump over something that is missing. The times are not known while the days are loaded
  const wantedStep = Number(useSearchParams().get('step')) || firstStep
  const firstOpen = (days ? missing : missing.slice(0, 2)).findIndex(Boolean)
  const step = Math.min(Math.max(1, wantedStep), firstOpen >= 0 ? firstOpen + 1 : CHECK)

  // Who hears the page, or goes through it with the keys, begins at the new step and not behind it
  const lastStep = useRef(step)
  useEffect(() => {
    if (lastStep.current === step) return
    lastStep.current = step
    place.current?.focus({ preventScroll: true })
  }, [step])

  // Never a booking for a time that nobody has chosen
  useEffect(() => {
    if (step === CHECK && wasMoved) goTo(3)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, wasMoved])

  function goTo(target: number) {
    clearMessages()
    const open = missing.slice(0, target - 1).findIndex(Boolean)
    if (open >= 0) toast.error(missing[open]!)
    const next = open >= 0 ? open + 1 : target
    // What stands on the page of the times now has been seen
    if (step === 3 && next === CHECK) setAgreed(null)
    if (next !== step) {
      const address = new URLSearchParams(window.location.search)
      address.set('step', String(next))
      // How far this is from the page where the booking began. After it "Back" leads out of it, see leaveTheSteps
      window.history.pushState({ steps: stepsBehind() + 1 }, '', `?${address.toString()}`)
    }
    top.current?.scrollIntoView({ block: 'start' })
  }

  async function book() {
    if (!wantedPickup || !wantedReturn || !quote) return
    setIsOpen(false)
    const booked = await run(async () => {
      const order = await apiFetch<OrderResponse>(office ? `${office}/orders` : '/orders', {
        method: 'POST',
        body: {
          pickupAddressId,
          deliveryAddressId: returnAddressId || pickupAddressId,
          pickupDay: wantedPickup.day,
          pickupWindowId: wantedPickup.windowId,
          returnDay: wantedReturn.day,
          returnWindowId: wantedReturn.windowId,
          specialInstructions: specialInstructions.trim() || null,
          paymentMethod,
          couponCode: usedCoupon,
          useCredit,
          items: requestOf(priced),
          total: quote.total,
          key: bookingKey
        }
      }).catch((err: unknown) => {
        setIsOpen(hadNoAnswer(err))
        throw err
      })
      isBooked.current = true
      dropDraft()
      noteBooked(order.id)
      await leaveTheSteps()
      // The first try had arrived, only its answer got lost. After it something else was chosen here
      if (order.totalAmount !== quote.total) toast.warning('Your booking had already reached us the first time. This is how we have it. Please check it.')
      else toast.success(office ? 'Booked.' : 'Your pickup is booked. Thank you!')
      if (onBooked) onBooked(order)
      else router.replace(orderPage(order.id))
    })
    setNotBooked(!booked)
    if (!booked) {
      // The room, the price or the coupon can have changed in the meantime
      setAgreed({ pickup: wantedPickup, back: wantedReturn })
      forget()
      reloadDays()
      loadCatalog(caller && { ...caller, addresses }).then(onCatalog, () => {})
    }
  }

  const addressOf = (id: string) => addresses.find((address) => address.id === id)

  return (
    <div className="mx-auto max-w-3xl scroll-mt-4" ref={top}>
      <ol className="mb-6 grid grid-cols-[repeat(auto-fit,minmax(4rem,1fr))] gap-2" aria-label="Booking steps">
        {steps.map((label, index) => (
          <li key={label}>
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              aria-current={step === index + 1 ? 'step' : undefined}
              className={cn('min-h-11 w-full rounded-lg text-sm', step === index + 1 ? 'font-bold' : 'text-muted')}
            >
              <span className={cn('mb-1.5 block h-2 rounded-full bg-line', index < step && 'bg-ironman-red')} aria-hidden />
              {`${index + 1}. ${label}`}
            </button>
          </li>
        ))}
      </ol>

      <section ref={place} tabIndex={-1} aria-label={steps[step - 1]} className="outline-none">
        {step === 1 ? (
          <BookingPieces clothingTypes={clothingTypes} categories={categories} pricing={pricing} lines={lines} onChange={setLines} />
        ) : null}

        {step === 2 ? (
          <div className="space-y-6">
            <AddressChoice
              title={office ? 'Where do we collect the clothes?' : 'Where should we collect your clothes?'}
              addresses={addresses}
              selectedId={pickupAddressId}
              onSelect={setPickupAddressId}
              onAdd={() => setNewAddressFor('pickup')}
            />
            <label className="tap-target flex items-center gap-3 font-bold">
              <input type="checkbox" checked={!returnAddressId} onChange={(event) => setReturnAddressId(event.target.checked ? '' : pickupAddressId)} />
              Return to the same address
            </label>
            {returnAddressId ? (
              <AddressChoice
                title="Where should we return them?"
                addresses={addresses}
                selectedId={returnAddressId}
                onSelect={setReturnAddressId}
                onAdd={() => setNewAddressFor('return')}
              />
            ) : null}
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-6">
            {daysError ? <LoadError text={daysError} onRetry={reloadDays} /> : null}
            {wasMoved ? (
              <p className="note-warn font-bold" role="alert">
                The time that you had chosen is not free any more. We propose the next one. Please check both times.
              </p>
            ) : null}
            {days && pickupDays ? (
              <>
                {numbers.sameDay ? <SameDayChoice days={serviceDays} hours={hours} extra={sameDayCharge(services, numbers.sameDay)} chosen={isSameDay} onChoose={setWantsSameDay} whyNot={notFast} /> : null}
                <VisitPicker title="When should we collect?" days={pickupDays} value={wantedPickup} onChange={setPickup} from={today()} later={later} />
                <div>
                  <VisitPicker title="When should we return them?" days={returnDays ?? []} value={wantedReturn} onChange={setBack} from={earliestReturn} forPieces={count} later={isSameDay ? null : later} />
                  <p className="mt-2 text-sm text-muted">
                    The work on these clothes takes {isSameDay ? (hours === 1 ? '1 hour' : `${hours} hours`) : serviceDays === 1 ? '1 day' : `${serviceDays} days`}.
                  </p>
                </div>
              </>
            ) : daysError ? null : (
              <DetailSkeleton />
            )}
          </div>
        ) : null}

        {step === CHECK && days && wantsSameDay && !isSameDay ? (
          <p className="note-warn mb-6 font-bold" role="alert">
            {office ? 'The clothes cannot come back on the same day any more. Please check the times.' : 'Your clothes cannot come back on the same day any more. Please check the times.'}
          </p>
        ) : null}
        {step === CHECK && days ? (
          <BookingReview
            items={priced}
            bill={bill}
            numbers={numbers}
            pickup={{ place: addressOf(pickupAddressId), day: days.find((day) => day.day === wantedPickup?.day), windowId: wantedPickup?.windowId }}
            back={{ place: addressOf(returnAddressId || pickupAddressId), day: days.find((day) => day.day === wantedReturn?.day), windowId: wantedReturn?.windowId }}
            paymentMethod={paymentMethod}
            onPaymentMethod={setPaymentMethod}
            coupons={coupons}
            couponCode={couponCode}
            couponOff={couponOff}
            couponNo={couponNo}
            quote={last}
            useCredit={useCredit}
            onUseCredit={setUseCredit}
            onCoupon={(code) => {
              clearError()
              setCouponNo(null)
              setCouponCode(code)
            }}
            specialInstructions={specialInstructions}
            onSpecialInstructions={setSpecialInstructions}
            onEdit={goTo}
            forCaller={Boolean(caller)}
          />
        ) : null}
        {/* After a tap on "Confirm booking" the bar says it, beside the button. The same words twice help nobody */}
        {step === CHECK && problem && !notBooked ? (
          <p className="note-warn mt-6 font-bold" role="alert">
            {problem} {office ? 'Nothing is lost: the booking stays on this device.' : 'Nothing is lost: your booking stays on this device.'}
          </p>
        ) : null}
      </section>

      <div
        ref={(element) => {
          dock(element)
          dockPlace.current = element
        }}
        data-dock={isSmall ? '' : undefined} className={cn(isSmall && 'sticky bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20', 'mt-8 flex flex-wrap items-center justify-end gap-x-3 gap-y-2 rounded-xl bg-surface py-2.5 pl-5 pr-2.5 shadow-dock')}>
        <div className="basis-full pr-2.5 empty:hidden">
          <ErrorHere />
        </div>
        {step === CHECK && busy && takesLong ? <p className="basis-full pr-2.5 text-sm font-bold" role="status">This is taking longer than usual. Please wait a moment, nothing is booked twice.</p> : null}
        {step === CHECK && notBooked && !busy ? <p className="basis-full pr-2.5 text-sm font-bold text-warn">{isOpen ? 'We do not know yet whether this order reached us. Please press “Confirm booking” once more: nothing is booked twice.' : problem ? (office ? 'This order is not booked yet. Nothing is lost: the booking stays on this device.' : 'This order is not booked yet. Nothing is lost: your booking stays on this device.') : 'This order is not booked yet. Please press “Confirm booking” once more.'}</p> : null}
        {/* On a small phone the total has a line of its own, or a long one would lie under the round button */}
        <div className={cn('min-w-0 flex-1', step === CHECK && 'max-[429px]:flex max-[429px]:basis-full max-[429px]:items-baseline max-[429px]:justify-between max-[429px]:gap-3 max-[429px]:pr-2.5', step < CHECK && bill.sameDay > 0 ? 'basis-32' : step === CHECK && problem ? 'basis-28' : 'basis-14')} aria-live="polite">
          <p className="text-sm text-muted">{!count ? 'Nothing selected yet' : step === CHECK ? pieces(count) : `Total for ${pieces(count)}`}</p>
          <p className="whitespace-nowrap text-xl font-bold">{formatBdt(count ? bill.total : 0)}</p>
          {count && step < CHECK && (bill.delivery > 0 || !bill.sameDay) ? <p className={cn('text-xs text-muted', bill.delivery > 0 || 'max-[359px]:hidden')}>{bill.delivery > 0 ? `with ${formatBdt(bill.delivery)} for pickup and return` : 'Pickup and return are free.'}</p> : null}
          {count && step < CHECK && bill.sameDay > 0 ? <p className="text-xs text-muted">with {formatBdt(bill.sameDay)} for the same day</p> : null}
          {count && step < CHECK && bill.credit > 0 ? <p className="text-xs text-muted">{office ? `The credit of ${formatBdt(bill.credit)} is already taken off.` : `Your credit of ${formatBdt(bill.credit)} is already taken off.`}</p> : null}
          {count && step < CHECK && couponOff ? <p className="text-xs text-warn">Coupon {couponCode} does not count now.</p> : null}
        </div>
        {step > 1 ? (
          <button type="button" onClick={() => goTo(step - 1)} aria-label="Back" className={cn('btn-round', step === CHECK && 'max-[359px]:hidden')}>
            <ArrowLeft className="h-5 w-5" aria-hidden />
          </button>
        ) : null}
        {step < CHECK ? (
          <button type="button" onClick={() => goTo(step + 1)} className={`${mainButton} min-h-14 px-5 text-base sm:px-7`}>
            Next step
          </button>
        ) : problem ? (
          <button type="button" onClick={askAgain} className={`${mainButton} min-h-14 px-5 text-base sm:px-7`}>
            <RotateCcw className="h-5 w-5" aria-hidden /> Try again
          </button>
        ) : (
          <button type="button" onClick={() => void book()} disabled={busy || !quote || missing.some(Boolean)} className={`${mainButton} min-h-14 px-5 text-base sm:px-7`}>
            {busy || checking ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : null}
            Confirm booking
          </button>
        )}
      </div>

      {newAddressFor ? (
        <AddressEditor
          first={!addresses.length}
          path={office ? `${office}/addresses` : undefined}
          onSaved={(saved) => {
            onCatalog({ ...catalog, addresses: [...addresses, saved] })
            if (newAddressFor === 'pickup') setPickupAddressId(saved.id)
            else setReturnAddressId(saved.id)
          }}
          onClose={() => setNewAddressFor(null)}
        />
      ) : null}
    </div>
  )
}

function requestOf(lines: CartLine[]) {
  return lines.map(({ clothingTypeId, serviceCategoryId, quantity, finish, notes }) => ({
    clothingTypeId,
    serviceCategoryId,
    quantity,
    finish,
    notes: notes.trim() || null
  }))
}

/** After so many seconds the price is asked again by itself, if there was no answer. */
const AGAIN = 10

/** The answers that say something about what was asked, for example about the coupon. */
const isRefusal = (err: unknown) => err instanceof ApiError && [400, 404, 409].includes(err.status)

/** The price of the backend, a moment after the last tap. Null, while it does not fit to what is chosen. */
function useQuote(path: string, lines: CartLine[], couponCode: string | null, useCredit: boolean, sameDay: boolean, onRefused: (message: string) => void) {
  const asked = lines.length ? JSON.stringify({ items: requestOf(lines).map((line) => ({ ...line, notes: null })), couponCode, useCredit, sameDay }) : null
  const [answer, setAnswer] = useState<{ asked: string; quote: QuoteResponse } | null>(null)
  const [failed, setFailed] = useState<{ asked: string; message: string } | null>(null)
  const [times, setTimes] = useState(0)
  const refused = useRef(onRefused)
  useEffect(() => {
    refused.current = onRefused
  })
  const quote = answer && answer.asked === asked ? answer.quote : null
  const wanted = quote ? null : asked
  const problem = failed && failed.asked === wanted ? failed.message : null

  useEffect(() => {
    if (!wanted) return
    let old = false
    const timer = window.setTimeout(() => {
      apiFetch<QuoteResponse>(path, { method: 'POST', body: JSON.parse(wanted) as Record<string, unknown> })
        .then((next) => {
          if (old) return
          setAnswer({ asked: wanted, quote: next })
          setFailed(null)
        })
        .catch((err) => {
          if (old) return
          const message = err instanceof Error ? err.message : 'The price could not be calculated.'
          // Without an answer the coupon stays: nobody has said anything against it
          if (couponCode && isRefusal(err)) refused.current(message)
          else setFailed({ asked: wanted, message })
        })
    }, 300)
    return () => {
      old = true
      window.clearTimeout(timer)
    }
  }, [wanted, path, times, couponCode])

  // The internet comes back while somebody looks at the page
  useEffect(() => {
    if (!problem) return
    const again = () => setTimes((before) => before + 1)
    const timer = window.setInterval(again, AGAIN * 1000)
    window.addEventListener('online', again)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('online', again)
    }
  }, [problem])

  function askAgain() {
    setFailed(null)
    setTimes((before) => before + 1)
  }

  // The box of the credits stays on the screen while the price is asked again
  return { quote, last: answer?.quote ?? null, problem, checking: Boolean(wanted) && !problem, askAgain, forget: () => setAnswer(null) }
}
