'use client'

import { useState } from 'react'
import { addressText } from '@/components/customer/address-editor'
import { Bill } from '@/components/orders/bill'
import { ItemLines } from '@/components/orders/item-lines'
import { Field, inputStyle, labelStyle, plainButton } from '@/components/ui/form'
import { dayText, timeText } from '@/lib/days'
import type { Bill as BillNumbers } from '@/lib/price-rule'
import { bkashKinds } from '@/lib/orders'
import { cn, formatBdt, localPhone } from '@/lib/utils'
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
  onCoupon: (code: string | null) => void
  specialInstructions: string
  onSpecialInstructions: (text: string) => void
  onEdit: (step: number) => void
}

/** Everything once more, before the last button. */
export function BookingReview(props: BookingReviewProps) {
  const { items, bill, quote, numbers, pickup, back, paymentMethod, onPaymentMethod, onEdit } = props
  return (
    <div className="space-y-6">
      <div>
        <Heading title="Clothes" onEdit={() => onEdit(1)} />
        <ItemLines items={items} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <VisitBlock title="Pickup" visit={pickup} onEdit={onEdit} />
        <VisitBlock title="Return" visit={back} onEdit={onEdit} />
      </div>

      <fieldset>
        <legend className={labelStyle}>How do you want to pay?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <PayBy active={paymentMethod === 'cod'} onChoose={() => onPaymentMethod('cod')} title="Cash" text="You pay when the clean clothes are back." />
          <PayBy
            active={paymentMethod === 'bkash'}
            onChoose={() => onPaymentMethod('bkash')}
            title="bKash"
            text={`You send the money${numbers.bkashNumber ? ` to ${localPhone(numbers.bkashNumber)}${numbers.bkashKind ? `, “${bkashKinds[numbers.bkashKind]}”,` : ''}` : ' to our number'} before we bring the clothes, or at the door.`}
          />
        </div>
      </fieldset>

      <Field label="Anything else we should know? (optional)">
        <textarea
          className={`${inputStyle} min-h-20`}
          maxLength={1000}
          value={props.specialInstructions}
          onChange={(event) => props.onSpecialInstructions(event.target.value)}
        />
      </Field>

      <Coupon coupons={props.coupons} code={props.couponCode} onCoupon={props.onCoupon} />

      {quote?.credits.length ? <Credits quote={quote} used={props.useCredit} onUse={props.onUseCredit} /> : null}

      <Bill services={bill.services} delivery={bill.delivery} freeDeliveryFrom={numbers.freeDeliveryFrom} discount={bill.discount} couponCode={props.couponCode} credit={bill.credit} total={bill.total} />
      <IfItIsLost items={items} factor={numbers.lossFactor} />
      <p className="text-sm text-gray-600">
        The total changes only if the delivery man counts another number of pieces at your door. You say yes to the new total first.
      </p>
    </div>
  )
}

/** The limit in taka stands here before the last button, so nobody finds it out later. */
function IfItIsLost({ items, factor }: { items: BookingReviewProps['items']; factor: number }) {
  const kinds = [...new Map(items.map((item) => [`${item.clothingTypeName}, ${item.serviceCategoryName}`, item.unitPrice]))].sort((one, two) => two[1] - one[1])
  return (
    <div className="rounded-lg border border-ironman-navy-100 px-3 py-3 text-sm text-gray-700" role="group" aria-label="If a piece is lost or ruined">
      <p className="font-bold text-ironman-navy">If we lose or ruin a piece</p>
      <p>We pay what it is worth today, at most {factor} times the price of the work, and you get that price back:</p>
      <ul className="mt-1">
        {kinds.map(([name, price]) => (
          <li key={name}>
            {name}: at most <strong className="text-ironman-navy">{formatBdt(price * factor)}</strong>, plus the {formatBdt(price)} back
          </li>
        ))}
      </ul>
      <p className="mt-1">Is a piece worth more than that? Then please do not send it with us. Tell us about a problem within 48 hours after the return.</p>
    </div>
  )
}

function Heading({ title, onEdit }: { title: string; onEdit: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h3 className="font-bold text-ironman-navy">{title}</h3>
      <button type="button" onClick={onEdit} className="tap-target focus-ring rounded-lg px-3 text-sm font-semibold text-ironman-red" aria-label={`Change: ${title}`}>
        Change
      </button>
    </div>
  )
}

function VisitBlock({ title, visit, onEdit }: { title: string; visit: Visit; onEdit: (step: number) => void }) {
  const window = visit.day?.windows.find((one) => one.id === visit.windowId)
  return (
    <div className="rounded-lg border border-ironman-navy-100 p-3">
      <Heading title={title} onEdit={() => onEdit(3)} />
      <p className="font-semibold text-ironman-navy">{visit.day && window ? `${dayText(visit.day.day)}, ${timeText(window)}` : 'Not chosen yet'}</p>
      <p className="mt-1 text-sm text-gray-700">{visit.place ? addressText(visit.place) : 'Not chosen yet'}</p>
      {visit.place ? <AtTheDoor place={visit.place} /> : null}
      <button type="button" onClick={() => onEdit(2)} className="focus-ring min-h-11 rounded text-sm font-semibold text-ironman-red">
        Another address
      </button>
    </div>
  )
}

const doorWords = { message: 'We send a message when we are there', call: 'We call you when we are there', no_bell: 'We do not ring the bell, we send a message' }

function AtTheDoor({ place }: { place: AddressResponse }) {
  return (
    <p className="mt-1 text-sm text-gray-700">
      {doorWords[place.contactWay]}
      {place.people.length ? `. Also there for you: ${place.people.join(', ')}` : ''}
    </p>
  )
}

function PayBy({ active, title, text, onChoose }: { active: boolean; title: string; text: string; onChoose: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onChoose}
      className={cn('focus-ring rounded-lg border p-3 text-left', active ? 'border-ironman-red bg-ironman-red-50' : 'border-ironman-navy-100 bg-white')}
    >
      <span className="block font-bold text-ironman-navy">{title}</span>
      <span className="mt-1 block text-sm text-gray-700">{text}</span>
    </button>
  )
}

/** Used by itself. The customer can keep it, for example if a big credit would be lost on a small order. */
function Credits({ quote, used, onUse }: { quote: QuoteResponse; used: boolean; onUse: (use: boolean) => void }) {
  const all = quote.credits.reduce((sum, credit) => sum + credit.amount, 0)
  return (
    <div className="rounded-lg bg-ironman-navy-50 px-3 py-3 text-sm text-gray-700" role="group" aria-label="Your credit">
      <label className="flex min-h-11 items-center gap-3 font-semibold text-ironman-navy">
        <input type="checkbox" className="h-5 w-5 focus-ring" checked={used} onChange={(event) => onUse(event.target.checked)} />
        Use your credit of {formatBdt(all)}
      </label>
      <ul>
        {quote.credits.map((credit) => (
          <li key={credit.id}>
            {formatBdt(credit.amount)}: “{credit.reason}”, until {dayText(credit.expiresOn, false)}
          </li>
        ))}
      </ul>
      {used && quote.creditLost > 0 ? (
        <p className="mt-1 font-semibold text-yellow-800">A credit is good for one order. {formatBdt(quote.creditLost)} of it would be lost here. You can keep it for a bigger order.</p>
      ) : null}
    </div>
  )
}

function Coupon({ coupons, code, onCoupon }: { coupons: CouponResponse[]; code: string | null; onCoupon: (code: string | null) => void }) {
  const [typed, setTyped] = useState('')
  if (code) {
    return (
      <p className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-ironman-navy-50 px-3 py-2 text-sm font-semibold text-ironman-navy">
        Coupon {code}
        <button type="button" className="tap-target focus-ring rounded px-2 text-ironman-red" onClick={() => onCoupon(null)}>
          Remove
        </button>
      </p>
    )
  }
  return (
    <div>
      <Field label="Coupon (optional)">
        <span className="flex gap-2">
          <input
            className={`${inputStyle} uppercase`}
            value={typed}
            autoCapitalize="characters"
            onChange={(event) => setTyped(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && typed.trim()) onCoupon(typed.trim().toUpperCase())
            }}
          />
          <button type="button" className={`${plainButton} mt-1`} disabled={!typed.trim()} onClick={() => onCoupon(typed.trim().toUpperCase())}>
            Use
          </button>
        </span>
      </Field>
      {coupons.length ? (
        <ul className="mt-2 space-y-2">
          {coupons.map((coupon) => (
            <li key={coupon.id} className="flex items-center justify-between gap-3 rounded-lg border border-ironman-navy-100 px-3 py-2 text-sm">
              <span>
                <strong className="text-ironman-navy">{coupon.code}</strong>{' '}
                {coupon.discountType === 'percent' ? `${coupon.discountValue}% off` : `${formatBdt(coupon.discountValue)} off`}
                {coupon.minOrderAmount ? `, from ${formatBdt(coupon.minOrderAmount)} of work` : ''}
                {coupon.description ? <span className="block text-gray-600">{coupon.description}</span> : null}
              </span>
              <button type="button" className="tap-target focus-ring rounded px-2 font-semibold text-ironman-red" onClick={() => onCoupon(coupon.code)}>
                Use
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
