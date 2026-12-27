'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ChangeList } from '@/components/ui/change-list'
import { Dialog, Field, inputStyle, mainButton, ReasonField } from '@/components/ui/form'
import { AmountInput } from '@/components/ui/amount-input'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { useAction } from '@/lib/use-action'
import { formatBdt, localPhone } from '@/lib/utils'
import type { BkashKind, DiscountType, NumbersResponse, PhoneOrderCopy } from '@/types'

const card = 'card p-5 sm:p-6'

/** Delivery charge and the like. Orders that are booked keep the numbers they were booked with. */
export function ShopNumbers() {
  const [numbers, setNumbers] = useState<NumbersResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => apiFetch<NumbersResponse>('/admin/numbers').then(setNumbers, (err) => setError(err instanceof Error ? err.message : 'The settings could not be loaded.')), [])
  useEffect(() => {
    void load()
  }, [load])

  if (!numbers) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={6} />
  return (
    <div className="space-y-6">
      <Offers numbers={numbers} onSaved={setNumbers} />
      <NumbersForm key={numbers.changes[0]?.at ?? 'first'} numbers={numbers} onSaved={setNumbers} />
      <ChangeList changes={numbers.changes} />
    </div>
  )
}

const extraText = ({ sameDayType, sameDayValue }: NumbersResponse) => (sameDayType === 'percent' ? `${sameDayValue}%` : formatBdt(sameDayValue))

/** What the whole shop offers, on or off. It counts at once, so a box asks for the reason first. */
function Offers({ numbers, onSaved }: { numbers: NumbersResponse; onSaved: (numbers: NumbersResponse) => void }) {
  const isOwner = useRight('SHOP_NUMBERS')
  const [asking, setAsking] = useState<Partial<Pick<NumbersResponse, 'deliveryChargeOn' | 'sameDayOn'>> | null>(null)
  const { deliveryChargeOn, sameDayOn } = numbers
  return (
    <section className={`${card} space-y-4`} aria-label="Delivery and same day">
      <h2 className="heading">Delivery and same day</h2>
      <Switch label="Charge for pickup and return" on={deliveryChargeOn} disabled={!isOwner} onChange={(on) => setAsking({ deliveryChargeOn: on })}>
        <span className="block">{deliveryChargeOn ? `Customers pay ${formatBdt(numbers.deliveryCharge)}, and nothing for ${formatBdt(numbers.freeDeliveryFrom)} or more of work.` : 'Pickup and return are free for every order.'}</span>
        {isOwner ? null : <span className="block">Only the owner can change this.</span>}
      </Switch>
      <Switch label="Back on the same day" on={sameDayOn} onChange={(on) => setAsking({ sameDayOn: on })}>
        {sameDayOn ? `Customers can book it for ${extraText(numbers)} more.` : 'Customers cannot book it now.'}
      </Switch>
      {asking ? <OfferBox numbers={numbers} change={asking} onSaved={onSaved} onClose={() => setAsking(null)} /> : null}
    </section>
  )
}

type OfferBoxProps = { numbers: NumbersResponse; change: Partial<NumbersResponse>; onSaved: (numbers: NumbersResponse) => void; onClose: () => void }

function OfferBox({ numbers, change, onSaved, onClose }: OfferBoxProps) {
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()
  const isSameDay = change.sameDayOn !== undefined
  const on = isSameDay ? change.sameDayOn : change.deliveryChargeOn

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const { changes: _, ...now } = numbers
      onSaved(await apiFetch<NumbersResponse>('/admin/numbers', { method: 'PUT', body: { ...now, ...change, reason: reason.trim() } }))
      onClose()
    }, 'Saved. This applies to new orders')
  }

  return (
    <Dialog title={isSameDay ? (on ? 'Offer the same day' : 'No longer offer the same day') : on ? 'Charge for pickup and return' : 'Make pickup and return free'} save={busy ? 'Saving…' : on ? 'Switch on' : 'Switch off'} busy={busy} onSubmit={save} onClose={onClose}>
      {isSameDay ? (
        on ? (
          <>
            <p>From now on customers can get their clothes back on the day of the pickup, for {extraText(numbers)} more. If the shop is late, the extra price goes off by itself.</p>
            <p>The shift lead sets the pieces for each day and the hours for each service. That is on the page of the shop, under “Limits”.</p>
          </>
        ) : (
          <p>From now on nobody can book it. Orders that are booked for the same day stay as they are.</p>
        )
      ) : on ? (
        <p>
          From now on new orders pay {formatBdt(numbers.deliveryCharge)} for pickup and return, and nothing for {formatBdt(numbers.freeDeliveryFrom)} or more of work. Orders that are booked keep their price.
        </p>
      ) : (
        <p>From now on pickup and return are free for every new order. Orders that are booked keep their price.</p>
      )}
      <ReasonField value={reason} onChange={setReason} often={isSameDay ? (on ? ['We have enough people', 'Customers ask for it'] : ['Too much work', 'Ironers are away']) : on ? ['Costs have increased'] : ['Free delivery is our promise', 'Offer for new customers']} />
    </Dialog>
  )
}

function NumbersForm({ numbers, onSaved }: { numbers: NumbersResponse; onSaved: (numbers: NumbersResponse) => void }) {
  const isOwner = useRight('SHOP_NUMBERS')
  const [draft, setDraft] = useState(() => ({
    deliveryCharge: String(numbers.deliveryCharge),
    freeDeliveryFrom: String(numbers.freeDeliveryFrom),
    extraTripCharge: String(numbers.extraTripCharge),
    sameDayType: numbers.sameDayType as string,
    sameDayValue: String(numbers.sameDayValue),
    changeAmount: String(numbers.changeAmount),
    creditLimit: String(numbers.creditLimit),
    creditDays: String(numbers.creditDays),
    lossFactor: String(numbers.lossFactor),
    claimHours: String(numbers.claimHours),
    answerHours: String(numbers.answerHours),
    searchHours: String(numbers.searchHours),
    doorWaitMinutes: String(numbers.doorWaitMinutes),
    refundDays: String(numbers.refundDays),
    bkashNumber: localPhone(numbers.bkashNumber),
    bkashKind: numbers.bkashKind ?? 'payment',
    shopPhone: localPhone(numbers.shopPhone),
    shopEmail: numbers.shopEmail ?? '',
    payCuts: numbers.payCutsAllowed ? 'on' : 'off',
    phoneOrderCopy: numbers.phoneOrderCopy as string
  }))
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const { sameDayType, bkashNumber, bkashKind, shopPhone, shopEmail, payCuts, phoneOrderCopy, ...rest } = draft
      const { deliveryChargeOn, sameDayOn } = numbers
      const amounts = Object.fromEntries(Object.entries(rest).map(([key, value]) => [key, Number(value)]))
      onSaved(await apiFetch<NumbersResponse>('/admin/numbers', { method: 'PUT', body: { ...amounts, deliveryChargeOn, sameDayOn, sameDayType, bkashNumber, bkashKind, shopPhone, shopEmail, payCutsAllowed: payCuts === 'on', phoneOrderCopy, reason: reason.trim() } }))
    }, 'Saved. This applies to new orders')
  }

  const number = (key: keyof typeof draft, label: string, off = false, whole = false) => (
    <Field label={label}>
      <AmountInput min={0} whole={whole} disabled={off} className={inputStyle} value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} />
    </Field>
  )
  const text = (key: keyof typeof draft, label: string, type: string) => (
    <Field label={label}>
      <input type={type} maxLength={200} disabled={!isOwner} className={inputStyle} value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} />
    </Field>
  )
  return (
    <form onSubmit={save} className="space-y-6">
      <section className={card} aria-label="Delivery">
        <h2 className="heading">Delivery charges and change</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {number('deliveryCharge', 'Pickup and return charge, in taka', false, true)}
          {number('freeDeliveryFrom', 'Free delivery for orders from, in taka', false, true)}
          {number('extraTripCharge', 'Third visit after two missed ones, in taka. 0: free', false, true)}
          {number('changeAmount', 'Morning change for each delivery man, in taka')}
        </div>
        {numbers.deliveryChargeOn ? null : <p className="mt-3 text-sm text-muted">Pickup and return are free at the moment. The first two numbers count again when the owner switches the charge on.</p>}
      </section>
      <section className={card} aria-label="Same day">
        <h2 className="heading">Extra price for the same day</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Field label="How it is counted">
            <select className={inputStyle} value={draft.sameDayType} onChange={(event) => setDraft({ ...draft, sameDayType: event.target.value as DiscountType })}>
              <option value="percent">Percent of the work</option>
              <option value="fixed">Taka for the whole order</option>
            </select>
          </Field>
          {number('sameDayValue', draft.sameDayType === 'percent' ? 'Extra price, in percent' : 'Extra price, in taka', false, true)}
        </div>
      </section>
      <section className={card} aria-label="Orders by phone">
        <h2 className="heading">Copy of an order by phone</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Field label="How the customer gets it">
            <select className={inputStyle} value={draft.phoneOrderCopy} onChange={(event) => setDraft({ ...draft, phoneOrderCopy: event.target.value as PhoneOrderCopy })}>
              <option value="sms">As an SMS</option>
              <option value="email">As an email</option>
              <option value="none">No copy</option>
            </select>
          </Field>
        </div>
        <p className="mt-3 text-sm text-muted">
          {draft.phoneOrderCopy === 'sms'
            ? 'An SMS costs money, in Bangla usually two of them. Customers with the app get the message there for free.'
            : draft.phoneOrderCopy === 'email'
              ? 'Only customers with a confirmed email address get it. Customers with the app get the message there. For all others, read the order back in the call.'
              : 'Customers with the app still get the message there. For all others, read the order back in the call.'}
        </p>
      </section>
      <section className={card} aria-label="Only the owner">
        <h2 className="heading">Only the owner can change these</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {text('bkashNumber', 'bKash number for customer payments', 'tel')}
          <Field label="Payment option in the bKash app">
            <select disabled={!isOwner} className={inputStyle} value={draft.bkashKind} onChange={(event) => setDraft({ ...draft, bkashKind: event.target.value as BkashKind })}>
              <option value="send_money">Send Money, for a personal number</option>
              <option value="payment">Payment, for a merchant number</option>
            </select>
          </Field>
          {text('shopPhone', 'Shop phone number', 'tel')}
          {text('shopEmail', 'Shop email address', 'email')}
          {number('lossFactor', 'Compensation limit for a lost or damaged item, as a multiple of the work price', !isOwner, true)}
          {number('creditLimit', 'Maximum credit per order by the operations admin, in taka', !isOwner)}
          {number('creditDays', 'Credit validity, in days', !isOwner, true)}
          <Field label="Wage deductions for damage or missing money">
            <select disabled={!isOwner} className={inputStyle} value={draft.payCuts} onChange={(event) => setDraft({ ...draft, payCuts: event.target.value })}>
              <option value="off">Off. The shop covers the loss</option>
              <option value="on">On. A lawyer has confirmed what is allowed</option>
            </select>
          </Field>
        </div>
      </section>
      <section className={card} aria-label="Our promises in numbers">
        <h2 className="heading">Our promises in numbers</h2>
        <p className="mt-1 text-sm text-muted">Only the owner can change these. The pages, the messages and the policies show the new numbers by themselves. Orders that are booked keep their time for a report and at the door.</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {number('claimHours', 'Time to report a problem after the return, in hours', !isOwner, true)}
          {number('answerHours', 'Time for our answer to a report, in hours', !isOwner, true)}
          {number('searchHours', 'Time to look for a missing item before it counts as lost, in hours', !isOwner, true)}
          {number('doorWaitMinutes', 'Time to wait at the door if nobody opens, in minutes', !isOwner, true)}
          {number('refundDays', 'Time until a refund is paid, in working days', !isOwner, true)}
        </div>
      </section>
      <section className={card} aria-label="Save">
        <ReasonField value={reason} onChange={setReason} often={['Costs have increased', 'New number', 'Offer for new customers']} />
        <button type="submit" className={`${mainButton} mt-4`} disabled={busy}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </section>
    </form>
  )
}
