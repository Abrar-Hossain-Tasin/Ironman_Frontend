'use client'

import { useEffect, useRef, useState } from 'react'
import { useLocale } from 'next-intl'
import { AddressWords } from '@/components/customer/address-editor'
import { Bill } from '@/components/orders/bill'
import { ItemLines } from '@/components/orders/item-lines'
import { Field, inputStyle, plainButton } from '@/components/ui/form'
import { dayText, timeText } from '@/lib/days'
import type { Bill as BillNumbers } from '@/lib/price-rule'
import { bkashKinds } from '@/lib/orders'
import { inLanguage } from '@/lib/shop'
import { formatBdt, localPhone } from '@/lib/utils'
import type { AddressResponse, CouponResponse, DayResponse, Finish, PaymentMethod, QuoteResponse, ShopNumbersResponse } from '@/types'

type Visit = { place?: AddressResponse; day?: DayResponse; windowId?: number }

type BookingReviewProps = {
  items: { clothingTypeName: string; serviceCategoryName: string; quantity: number; finish: Finish; notes: string; unitPrice: number; subtotal: number }[]
  bill: BillNumbers
  /** The answer of the backend, with the credits of the customer. */
  quote: QuoteResponse | null
  useCredit: boolean
  onUseCredit: (use: boolean) => void
  numbers: ShopNumbersResponse
  pickup: Visit
  back: Visit
  paymentMethod: PaymentMethod
  onPaymentMethod: (method: PaymentMethod) => void
  coupons: CouponResponse[]
  couponCode: string | null
  /** Why the coupon does not count for these clothes. */
  couponOff: string | null
  /** Why the last code was not taken at all. */
  couponNo: string | null
  onCoupon: (code: string | null) => void
  specialInstructions: string
  onSpecialInstructions: (text: string) => void
  onEdit: (step: number) => void
  /** The office books for a caller, so nothing here says "your". */
  forCaller?: boolean
}

/** Everything once more, before the last button. */
export function BookingReview(props: BookingReviewProps) {
  const { items, bill, quote, numbers, pickup, back, paymentMethod, onPaymentMethod, onEdit } = props
  return (
    <div className="space-y-6">
      <div className="card p-5">
        <Heading title="Clothes" onEdit={() => onEdit(1)} />
        <ItemLines items={items} />
      </div>
      {/* Right under the clothes it is about, on the first screen, while "Confirm booking" stands at the bottom already (CU-06) */}
      <IfItIsLost items={items} factor={numbers.lossFactor} hours={numbers.claimHours} />

      <div className="grid gap-6 sm:grid-cols-2">
        <VisitBlock title="Pickup" visit={pickup} onEdit={onEdit} />
        <VisitBlock title="Return" visit={back} isSamePlace={back.place?.id === pickup.place?.id} onEdit={onEdit} />
      </div>

      <fieldset>
        <legend className="heading">How would you like to pay?</legend>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <PayBy active={paymentMethod === 'cod'} onChoose={() => onPaymentMethod('cod')} title="Cash" text="You pay when your clean clothes are returned." />
          <PayBy
            active={paymentMethod === 'bkash'}
            onChoose={() => onPaymentMethod('bkash')}
            title="bKash"
            text={`You send the money${numbers.bkashNumber ? ` to ${localPhone(numbers.bkashNumber)}${numbers.bkashKind ? `, “${bkashKinds[numbers.bkashKind]}”,` : ''}` : ' to our number'} before we bring the clothes, or at the door.`}
          />
        </div>
      </fieldset>

      <div className="card space-y-5 p-5">
        <Field label="Special instructions (optional)">
          <textarea className={`${inputStyle} min-h-20`} maxLength={1000} value={props.specialInstructions} onChange={(event) => props.onSpecialInstructions(event.target.value)} />
        </Field>
        <Coupon coupons={props.coupons} code={props.couponCode} off={props.couponOff} no={props.couponNo} hasSameDay={bill.sameDay > 0} onCoupon={props.onCoupon} />
        {quote?.credits.length ? <Credits quote={quote} forCaller={props.forCaller} used={props.useCredit} onUse={props.onUseCredit} /> : null}
      </div>

      <div className="card p-5">
        <Bill services={bill.services} delivery={bill.delivery} freeDeliveryFrom={numbers.freeDeliveryFrom} sameDay={bill.sameDay} discount={bill.discount} couponCode={props.couponCode} credit={bill.credit} total={bill.total} />
        {bill.sameDay > 0 ? <p className="mt-3 text-sm text-muted">If we do not bring your clothes back on this day, you do not pay the {formatBdt(bill.sameDay)} for it.</p> : null}
        <p className="mt-3 text-sm text-muted">
          The total changes only if the count at your door differs from your booking, and only after you approve the new total.
        </p>
      </div>
    </div>
  )
}

/** The limit in taka stands here before the last button, so nobody finds it out later. */
function IfItIsLost({ items, factor, hours }: { items: BookingReviewProps['items']; factor: number; hours: number }) {
  const kinds = [...new Map(items.map((item) => [`${item.clothingTypeName}, ${item.serviceCategoryName}`, item.unitPrice]))].sort((one, two) => two[1] - one[1])
  return (
    <div className="well p-5 text-sm text-muted" role="group" aria-label="If an item is lost or damaged">
      <p className="font-bold">If we lose or damage an item</p>
      {/* The amounts first: on a small phone they are what stands above the bar */}
      <ul className="mt-1">
        {kinds.map(([name, price]) => (
          <li key={name}>
            {name}: up to <strong>{formatBdt(price * factor)}</strong>, plus a refund of {formatBdt(price)}
          </li>
        ))}
      </ul>
      <p className="mt-1">Where possible, we repair or replace it. Otherwise we pay its current value, up to {factor} times the price of the work, and refund the price of that work.</p>
      <p className="mt-1">Please do not send us items worth more than this limit. Report any problem within {hours} hours of the return.</p>
    </div>
  )
}

function Heading({ title, onEdit }: { title: string; onEdit: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h3 className="heading">{title}</h3>
      <button type="button" onClick={onEdit} className="btn-text" aria-label={`Change: ${title}`}>
        Change
      </button>
    </div>
  )
}

type VisitBlockProps = { title: string; visit: Visit; isSamePlace?: boolean; onEdit: (step: number) => void }

function VisitBlock({ title, visit, isSamePlace = false, onEdit }: VisitBlockProps) {
  const window = visit.day?.windows.find((one) => one.id === visit.windowId)
  return (
    <div className="card p-5">
      <Heading title={title} onEdit={() => onEdit(3)} />
      <p className="font-bold">{visit.day && window ? `${dayText(visit.day.day)}, ${timeText(window)}` : 'Not selected yet'}</p>
      <p className="mt-1 text-sm text-muted">{isSamePlace ? 'At the same address' : visit.place ? <AddressWords address={visit.place} /> : 'Not selected yet'}</p>
      {isSamePlace ? null : (
        <>
          {visit.place ? <AtTheDoor place={visit.place} /> : null}
          <button type="button" onClick={() => onEdit(2)} className="btn-text">
            Another address
          </button>
        </>
      )}
    </div>
  )
}

const doorWords = { message: 'We will send a message when we arrive', call: 'We will call you when we arrive', no_bell: 'We will not ring the bell; we will send a message' }

function AtTheDoor({ place }: { place: AddressResponse }) {
  return (
    <p className="mt-1 text-sm text-muted">
      {doorWords[place.contactWay]}
      {place.people.length ? `. Also authorised: ${place.people.join(', ')}` : ''}
    </p>
  )
}

function PayBy({ active, title, text, onChoose }: { active: boolean; title: string; text: string; onChoose: () => void }) {
  return (
    <button type="button" aria-pressed={active} onClick={onChoose} className="option">
      <span className="block font-bold">{title}</span>
      <span className="mt-1 block text-sm text-muted">{text}</span>
    </button>
  )
}

/** Used by itself. The customer can keep it, for example if a big credit would be lost on a small order. */
function Credits({ quote, used, forCaller = false, onUse }: { quote: QuoteResponse; used: boolean; forCaller?: boolean; onUse: (use: boolean) => void }) {
  const all = quote.credits.reduce((sum, credit) => sum + credit.amount, 0)
  return (
    <div className="well px-4 py-3 text-sm text-muted" role="group" aria-label={forCaller ? 'Credit of the caller' : 'Your credit'}>
      <label className="flex min-h-11 items-center gap-3 font-bold">
        <input type="checkbox" checked={used} onChange={(event) => onUse(event.target.checked)} />
        <span>{forCaller ? `Use the credit of the caller, ${formatBdt(all)}` : quote.credits.length > 1 ? `Use your ${quote.credits.length} credits, together ${formatBdt(all)}` : `Use your credit of ${formatBdt(all)}`}</span>
      </label>
      <ul>
        {quote.credits.map((credit) => (
          <li key={credit.id}>
            {formatBdt(credit.amount)}: “{credit.reason}”, until {dayText(credit.expiresOn, false)}
          </li>
        ))}
      </ul>
      {used && quote.creditLost > 0 ? (
        <p className="mt-1 font-bold text-warn">This order needs only {formatBdt(quote.creditAmount)} of it. A credit cannot be split between two orders, so {formatBdt(quote.creditLost)} would be lost. {forCaller ? 'Please ask the caller whether to keep it for a larger order.' : 'You may prefer to keep it for a larger order.'}</p>
      ) : null}
    </div>
  )
}

type CouponProps = { coupons: CouponResponse[]; code: string | null; off: string | null; no: string | null; hasSameDay: boolean; onCoupon: (code: string | null) => void }

function Coupon({ coupons, code, off, no, hasSameDay, onCoupon }: CouponProps) {
  const language = useLocale()
  const [typed, setTyped] = useState('')
  const reason = useRef<HTMLParagraphElement>(null)
  // With large letters the field can be far away from where somebody looks
  useEffect(() => {
    if (no) reason.current?.scrollIntoView({ block: 'center' })
  }, [no])
  const onlyWork = hasSameDay ? <p className="mt-2 text-sm text-muted">A coupon counts only for the price of the work, not for the extra price of the same day.</p> : null
  if (code) {
    return (
      <div className="well px-4 py-2">
        <p className="flex flex-wrap items-center justify-between gap-2 font-bold">
          Coupon {code}
          <button type="button" className="btn-text" onClick={() => onCoupon(null)}>
            Remove
          </button>
        </p>
        {off ? (
          <div className="pb-2 text-sm text-warn">
            <p className="font-bold">{off}</p>
            <p>So it does not count now. As soon as the order fits, it counts again by itself.</p>
          </div>
        ) : null}
        {onlyWork}
      </div>
    )
  }
  return (
    <div>
      <Field label="Coupon (optional)">
        <span className="flex flex-wrap gap-x-2">
          <input
            className={`${inputStyle} w-auto min-w-[min(9rem,100%)] flex-1 uppercase`}
            value={typed}
            autoCapitalize="characters"
            onChange={(event) => setTyped(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && typed.trim()) onCoupon(typed.trim().toUpperCase())
            }}
          />
          <button type="button" className={`${plainButton} mt-1 min-h-12 flex-none whitespace-nowrap px-4`} disabled={!typed.trim()} aria-label="Use this coupon code" onClick={() => onCoupon(typed.trim().toUpperCase())}>
            Use
          </button>
        </span>
      </Field>
      {no ? (
        <p ref={reason} className="note-bad mt-2 font-bold" role="alert">
          {no}
        </p>
      ) : null}
      {onlyWork}
      {coupons.length ? (
        <ul className="mt-2 space-y-2">
          {coupons.map((coupon) => (
            <li key={coupon.id} className="well flex flex-wrap items-center justify-between gap-x-3 px-4 py-2 text-sm">
              <span className="min-w-0">
                <strong translate="no">{coupon.code}</strong>{' '}
                <span>{coupon.discountType === 'percent' ? `${coupon.discountValue}% off` : `${formatBdt(coupon.discountValue)} off`}</span>
                {coupon.maxDiscountAmount ? <span>{`, at most ${formatBdt(coupon.maxDiscountAmount)}`}</span> : null}
                {coupon.minOrderAmount ? <span>{`, for ${formatBdt(coupon.minOrderAmount)} or more of work`}</span> : null}
                {(language === 'bn' ? coupon.descriptionBn : coupon.description) ? (
                  <span className="block text-muted" translate="no">
                    {inLanguage(language, coupon.description, coupon.descriptionBn)}
                  </span>
                ) : null}
              </span>
              <button type="button" className="btn-text" aria-label={`Use: ${coupon.code}`} onClick={() => onCoupon(coupon.code)}>
                Use
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
