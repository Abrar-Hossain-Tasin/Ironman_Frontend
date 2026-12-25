'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react'
import { toast } from '@/lib/toast'
import { AddressEditor } from '@/components/customer/address-editor'
import { AddressChoice } from '@/components/orders/address-choice'
import { BookingPieces, type CartLine } from '@/components/orders/booking-pieces'
import { BookingReview } from '@/components/orders/booking-review'
import { firstVisit, isPossible, useDays, VisitPicker, type VisitTime } from '@/components/orders/visit-picker'
import { mainButton, plainButton } from '@/components/ui/form'
import { DetailSkeleton } from '@/components/ui/skeleton'
import { apiFetch, endpoints } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { dropDraft, keepDraft, readDraft } from '@/lib/cart'
import { addDays, today } from '@/lib/days'
import { orderPage } from '@/lib/menu'
import { pieces } from '@/lib/orders'
import { billOf, couponDiscount, servicesTotal } from '@/lib/price-rule'
import { useAction } from '@/lib/use-action'
import { cn, formatBdt } from '@/lib/utils'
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

const steps = ['Clothes', 'Address', 'Time', 'Check'] as const
const CHECK = steps.length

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

  // The caller stays the same as long as this is open
  const [person] = useState(caller)
  useEffect(() => {
    let old = false
    Promise.all([loadCatalog(person), person ? person.again : reorderOrderId ? apiFetch<OrderResponse>(`/orders/${reorderOrderId}`) : null])
      .then(([next, order]) => {
        if (old) return
        setAgain(order)
        setCatalog(next)
      })
      .catch((err) => !old && setError(err instanceof Error ? err.message : 'The price list could not be loaded.'))
    return () => {
      old = true
    }
  }, [reorderOrderId, person])

  if (error) return <p className="rounded-lg bg-white p-5 font-semibold text-ironman-red shadow-soft">{error}</p>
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
  const [step, setStep] = useState(again && lines.length && addresses.length ? CHECK : 1)
  const [pickupAddressId, setPickupAddressId] = useState(
    () => lastPickup || known(draft.pickupAddressId) || (addresses.find((address) => address.defaultAddress) ?? addresses[0])?.id || ''
  )
  const [returnAddressId, setReturnAddressId] = useState(() => (lastReturn && lastReturn !== lastPickup ? lastReturn : known(draft.returnAddressId)))
  const [pickup, setPickup] = useState<VisitTime | null>(draft.pickup ?? null)
  const [back, setBack] = useState<VisitTime | null>(draft.back ?? null)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(again?.paymentMethod ?? draft.paymentMethod ?? 'cod')
  const [specialInstructions, setSpecialInstructions] = useState(again?.specialInstructions ?? draft.specialInstructions ?? '')
  const [couponCode, setCouponCode] = useState<string | null>(draft.couponCode ?? null)
  const [useCredit, setUseCredit] = useState(true)
  const [newAddressFor, setNewAddressFor] = useState<'pickup' | 'return' | null>(null)
  const { days, error: daysError, later, reload: reloadDays } = useDays()
  const { busy, run } = useAction()
  const top = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!again) return
    const gone = again.items.length - linesOf(again, pricing).length
    if (gone > 0) toast.warning(`${gone === 1 ? 'One line' : `${gone} lines`} of ${again.orderNumber} cannot be booked any more. Please look at the clothes.`)
    else toast.success(`The same as ${again.orderNumber}, with the prices of today. Please look at the times.`)
    // Only once, when the page opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    keepDraft({ userId, lines, pickupAddressId, returnAddressId, pickup, back, paymentMethod, specialInstructions, couponCode })
  }, [userId, lines, pickupAddressId, returnAddressId, pickup, back, paymentMethod, specialInstructions, couponCode])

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
  const offer = coupons.find((coupon) => coupon.code === couponCode)
  const ownBill = billOf(services, numbers, 0, offer ? couponDiscount(services, offer) : 0)
  const { quote, last, checking, forget } = useQuote(office ? `${office}/quote` : '/orders/quote', priced, couponCode, useCredit, (message) => {
    toast.error(message)
    setCouponCode(null)
  })
  const bill = quote
    ? { ...ownBill, services: quote.servicesTotal, delivery: quote.deliveryCharge, discount: quote.discountAmount, credit: quote.creditAmount, total: quote.total }
    : ownBill

  // ── When ───────────────────────────────────────────────────────────────────
  const serviceDays = Math.max(0, ...priced.map((line) => categories.find((category) => category.id === line.serviceCategoryId)?.serviceDays ?? 0))
  const wantedPickup = days && isPossible(days, pickup, today()) ? pickup : days && firstVisit(days, today(), 0, again?.pickup.windowId)
  const earliestReturn = wantedPickup ? addDays(wantedPickup.day, serviceDays) : today()
  const wantedReturn = days && isPossible(days, back, earliestReturn, count) ? back : days && firstVisit(days, earliestReturn, count, again?.delivery.windowId)

  const missing: (string | null)[] = [
    count === 0 ? 'Please choose at least one piece.' : null,
    addresses.length === 0 || !pickupAddressId ? 'Please add the address where we collect the clothes.' : null,
    !wantedPickup || !wantedReturn ? 'Please choose a time for the pickup and for the return.' : null
  ]

  function goTo(target: number) {
    const open = missing.slice(0, target - 1).findIndex(Boolean)
    if (open >= 0) toast.error(missing[open]!)
    setStep(open >= 0 ? open + 1 : target)
    top.current?.scrollIntoView({ block: 'start' })
  }

  async function book() {
    if (!wantedPickup || !wantedReturn || !quote) return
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
          couponCode,
          useCredit,
          items: requestOf(priced),
          total: quote.total
        }
      })
      dropDraft()
      if (onBooked) onBooked(order)
      else router.push(orderPage(order.id))
    }, office ? 'Booked.' : 'Booked. Thank you!')
    if (!booked) {
      // The room, the price or the coupon can have changed in the meantime
      forget()
      reloadDays()
      loadCatalog(caller && { ...caller, addresses }).then(onCatalog, () => {})
    }
  }

  const addressOf = (id: string) => addresses.find((address) => address.id === id)

  return (
    <div className="mx-auto max-w-3xl" ref={top}>
      <ol className="mb-4 grid grid-cols-4 gap-2" aria-label="Steps of the booking">
        {steps.map((label, index) => (
          <li key={label}>
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              aria-current={step === index + 1 ? 'step' : undefined}
              className={cn(
                'tap-target focus-ring w-full rounded-lg border-b-4 bg-white px-1 py-2 text-sm font-semibold',
                step === index + 1 ? 'border-ironman-red text-ironman-red' : index + 1 < step ? 'border-ironman-navy text-ironman-navy' : 'border-ironman-navy-100 text-gray-500'
              )}
            >
              {index + 1}. {label}
            </button>
          </li>
        ))}
      </ol>

      <section className="rounded-t-lg border border-ironman-navy-100 bg-white p-4 shadow-soft sm:p-5">
        {step === 1 ? (
          <BookingPieces clothingTypes={clothingTypes} categories={categories} pricing={pricing} lines={lines} onChange={setLines} />
        ) : null}

        {step === 2 ? (
          <div className="space-y-6">
            <AddressChoice
              title="Where do we collect the clothes?"
              addresses={addresses}
              selectedId={pickupAddressId}
              onSelect={setPickupAddressId}
              onAdd={() => setNewAddressFor('pickup')}
            />
            <label className="tap-target flex items-center gap-3 font-semibold text-ironman-navy">
              <input
                type="checkbox"
                className="h-5 w-5 accent-ironman-red"
                checked={!returnAddressId}
                onChange={(event) => setReturnAddressId(event.target.checked ? '' : pickupAddressId)}
              />
              Bring them back to the same address
            </label>
            {returnAddressId ? (
              <AddressChoice
                title="Where do we bring them back?"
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
            {daysError ? <p className="font-semibold text-ironman-red">{daysError}</p> : null}
            {days ? (
              <>
                <VisitPicker title="When do we collect?" days={days} value={wantedPickup} onChange={setPickup} from={today()} later={later} />
                <div>
                  <VisitPicker title="When do we bring them back?" days={days} value={wantedReturn} onChange={setBack} from={earliestReturn} forPieces={count} later={later} />
                  <p className="mt-2 text-sm text-gray-600">
                    The work on these clothes takes {serviceDays === 1 ? '1 day' : `${serviceDays} days`}.
                  </p>
                </div>
              </>
            ) : daysError ? null : (
              <DetailSkeleton />
            )}
          </div>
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
            quote={last}
            useCredit={useCredit}
            onUseCredit={setUseCredit}
            onCoupon={setCouponCode}
            specialInstructions={specialInstructions}
            onSpecialInstructions={setSpecialInstructions}
            onEdit={goTo}
          />
        ) : null}
      </section>

      <div className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-b-lg border border-t-0 border-ironman-navy-100 bg-white p-4 shadow-soft">
        <div aria-live="polite">
          <p className="text-xl font-bold text-ironman-navy">{formatBdt(count ? bill.total : 0)}</p>
          <p className="text-xs text-gray-600">
            {count ? `${pieces(count)}, ${bill.delivery > 0 ? `with ${formatBdt(bill.delivery)} for pickup and return` : 'pickup and return are free'}` : 'Nothing chosen yet'}
          </p>
        </div>
        <div className="flex gap-2">
          {step > 1 ? (
            <button type="button" onClick={() => goTo(step - 1)} className={`${plainButton} inline-flex items-center gap-1`}>
              <ArrowLeft className="h-4 w-4" aria-hidden /> Back
            </button>
          ) : null}
          {step < CHECK ? (
            <button type="button" onClick={() => goTo(step + 1)} className={`${mainButton} inline-flex items-center gap-1`}>
              Continue <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          ) : (
            <button type="button" onClick={() => void book()} disabled={busy || !quote || missing.some(Boolean)} className={`${mainButton} inline-flex items-center gap-2`}>
              {busy || checking ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
              Book for {formatBdt(bill.total)}
            </button>
          )}
        </div>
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

/** The price of the backend, a moment after the last tap. Null, while it does not fit to what is chosen. */
function useQuote(path: string, lines: CartLine[], couponCode: string | null, useCredit: boolean, onRefused: (message: string) => void) {
  const asked = lines.length ? JSON.stringify({ items: requestOf(lines).map((line) => ({ ...line, notes: null })), couponCode, useCredit }) : null
  const [answer, setAnswer] = useState<{ asked: string; quote: QuoteResponse } | null>(null)
  const refused = useRef(onRefused)
  useEffect(() => {
    refused.current = onRefused
  })
  const quote = answer && answer.asked === asked ? answer.quote : null
  const wanted = quote ? null : asked

  useEffect(() => {
    if (!wanted) return
    let old = false
    const timer = window.setTimeout(() => {
      apiFetch<QuoteResponse>(path, { method: 'POST', body: JSON.parse(wanted) as Record<string, unknown> })
        .then((next) => !old && setAnswer({ asked: wanted, quote: next }))
        .catch((err) => !old && refused.current(err instanceof Error ? err.message : 'The price could not be checked.'))
    }, 300)
    return () => {
      old = true
      window.clearTimeout(timer)
    }
  }, [wanted, path])

  // The box of the credits stays on the screen while the price is asked again
  return { quote, last: answer?.quote ?? null, checking: Boolean(wanted), forget: () => setAnswer(null) }
}
