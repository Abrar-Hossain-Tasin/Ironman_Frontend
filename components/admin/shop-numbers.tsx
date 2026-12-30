'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ChangeList } from '@/components/ui/change-list'
import { Dialog, Field, inputStyle, mainButton, plainButton, ReasonField } from '@/components/ui/form'
import { AmountInput } from '@/components/ui/amount-input'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Sure } from '@/components/ui/sure'
import { Switch } from '@/components/ui/switch'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { toast } from '@/lib/toast'
import { useAction } from '@/lib/use-action'
import { isUnusual } from '@/lib/usual-numbers'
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

const labels: Record<string, string> = {
  deliveryCharge: 'Pickup and return charge, in taka',
  freeDeliveryFrom: 'Free delivery for orders from, in taka',
  extraTripCharge: 'Third visit after two missed ones, in taka. 0: free',
  changeAmount: 'Morning change for each delivery man, in taka',
  bkashNumber: 'bKash number for customer payments',
  shopPhone: 'Shop phone number',
  shopEmail: 'Shop email address',
  lossFactor: 'Compensation limit for a lost or damaged item, as a multiple of the work price',
  creditLimit: 'Maximum credit per order by the operations admin, in taka',
  creditDays: 'Credit validity, in days',
  claimHours: 'Time to report a problem after the return, in hours',
  answerHours: 'Time for our answer to a report, in hours',
  searchHours: 'Time to look for a missing item before it counts as lost, in hours',
  doorWaitMinutes: 'Time to wait at the door if nobody opens, in minutes',
  refundDays: 'Time until a refund is paid, in working days',
  bkashKind: 'Payment option in the bKash app',
  payCuts: 'Wage deductions for damage or missing money',
  sameDayType: 'How it is counted',
  phoneOrderCopy: 'Copy of an order by phone'
}
const labelOf = (key: string, sameDayType?: string) => (key === 'sameDayValue' ? (sameDayType === 'percent' ? 'Extra price, in percent' : 'Extra price, in taka') : labels[key])

/** What can be chosen, and its words. */
const choices: Record<string, Record<string, string>> = {
  sameDayType: { percent: 'Percent of the work', fixed: 'Taka for the whole order' },
  phoneOrderCopy: { sms: 'As an SMS', email: 'As an email', none: 'No copy' },
  bkashKind: { send_money: 'Send Money, for a personal number', payment: 'Payment, for a merchant number' },
  payCuts: { off: 'Off. The shop covers the loss', on: 'On. A lawyer has confirmed what is allowed' }
}
const optionsOf = (key: string) =>
  Object.entries(choices[key]).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ))

type Change = { key: string; label: string; from: string; to: string; unusual: boolean }

/** Old and new side by side, before anything counts. A number that looks like a slip needs a tick of its own. */
function BeforeSaving({ changes, busy, onSave, onClose }: { changes: Change[]; busy: boolean; onSave: (reason: string) => void; onClose: () => void }) {
  const [reason, setReason] = useState('')
  return (
    <Dialog
      title="Save these numbers?"
      save={busy ? 'Saving…' : 'Save'}
      busy={busy}
      onSubmit={(event) => {
        event.preventDefault()
        onSave(reason.trim())
      }}
      onClose={onClose}
    >
      <ul className="lines">
        {changes.map((change) => (
          <li key={change.key} className="py-3">
            <p className="text-sm">{change.label}</p>
            <p className="font-bold">
              <span className="text-muted">Old</span> <span>{change.from || '–'}</span> → <span className="text-muted">New</span> <span className="text-xl">{change.to || '–'}</span>
            </p>
            {change.unusual ? <p className="text-sm font-bold text-warn">This is unusual. Is a digit wrong?</p> : null}
          </li>
        ))}
      </ul>
      <ReasonField value={reason} onChange={setReason} often={['Costs have increased', 'New number', 'Offer for new customers']} />
      {changes.some((change) => change.unusual) ? <Sure>I have checked it. The unusual number is right</Sure> : null}
    </Dialog>
  )
}

function NumbersForm({ numbers, onSaved }: { numbers: NumbersResponse; onSaved: (numbers: NumbersResponse) => void }) {
  const isOwner = useRight('SHOP_NUMBERS')
  const [first] = useState(() => ({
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
  const [draft, setDraft] = useState(first)
  const [asked, setAsked] = useState<Change[] | null>(null)
  const { busy, run } = useAction()

  function ask(event: FormEvent) {
    event.preventDefault()
    const percent = draft.sameDayType === 'percent'
    const sameKind = draft.sameDayType === first.sameDayType
    const changes = (Object.keys(first) as (keyof typeof first)[]).flatMap((key) => {
      const [from, to] = [first[key], draft[key].trim()]
      const isNumber = typeof numbers[key as keyof NumbersResponse] === 'number'
      if (isNumber ? Number(from) === Number(to) : from === to) return []
      const words = choices[key]
      return [{ key, label: labelOf(key, draft.sameDayType), from: words?.[from] ?? from, to: words?.[to] ?? to, unusual: isNumber && isUnusual(key, Number(to), key === 'sameDayValue' && !sameKind ? 0 : Number(from), percent) }]
    })
    // Another kind of extra price makes another price of the same number
    if (!sameKind && !changes.some((change) => change.key === 'sameDayValue')) {
      const value = Number(draft.sameDayValue)
      changes.push({ key: 'sameDayValue', label: labelOf('sameDayValue', draft.sameDayType), from: first.sameDayValue, to: draft.sameDayValue, unusual: isUnusual('sameDayValue', value, 0, percent) })
    }
    if (changes.length) setAsked(changes)
    else toast.warning('No number was changed.')
  }

  function save(reason: string) {
    void run(async () => {
      const { sameDayType, bkashNumber, bkashKind, shopPhone, shopEmail, payCuts, phoneOrderCopy, ...rest } = draft
      const { deliveryChargeOn, sameDayOn } = numbers
      const amounts = Object.fromEntries(Object.entries(rest).map(([key, value]) => [key, Number(value)]))
      onSaved(await apiFetch<NumbersResponse>('/admin/numbers', { method: 'PUT', body: { ...amounts, deliveryChargeOn, sameDayOn, sameDayType, bkashNumber, bkashKind, shopPhone, shopEmail, payCutsAllowed: payCuts === 'on', phoneOrderCopy, reason } }))
      setAsked(null)
    }, 'Saved. This applies to new orders')
  }

  const number = (key: keyof typeof draft, off = false, whole = false) => (
    <Field label={labelOf(key, draft.sameDayType)}>
      <AmountInput min={0} whole={whole} disabled={off} className={inputStyle} value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} />
    </Field>
  )
  const text = (key: keyof typeof draft, type: string) => (
    <Field label={labelOf(key)}>
      <input type={type} maxLength={200} disabled={!isOwner} className={inputStyle} value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} />
    </Field>
  )
  return (
    <>
    <form onSubmit={ask} className="space-y-6">
      <section className={card} aria-label="Delivery">
        <h2 className="heading">Delivery charges and change</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {number('deliveryCharge', false, true)}
          {number('freeDeliveryFrom', false, true)}
          {number('extraTripCharge', false, true)}
          {number('changeAmount')}
        </div>
        {numbers.deliveryChargeOn ? null : <p className="mt-3 text-sm text-muted">Pickup and return are free at the moment. The first two numbers count again when the owner switches the charge on.</p>}
      </section>
      <section className={card} aria-label="Same day">
        <h2 className="heading">Extra price for the same day</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Field label={labels.sameDayType}>
            <select className={inputStyle} value={draft.sameDayType} onChange={(event) => setDraft({ ...draft, sameDayType: event.target.value as DiscountType })}>
              {optionsOf('sameDayType')}
            </select>
          </Field>
          {number('sameDayValue', false, true)}
        </div>
      </section>
      <section className={card} aria-label="Orders by phone">
        <h2 className="heading">Copy of an order by phone</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Field label="How the customer gets it">
            <select className={inputStyle} value={draft.phoneOrderCopy} onChange={(event) => setDraft({ ...draft, phoneOrderCopy: event.target.value as PhoneOrderCopy })}>
              {optionsOf('phoneOrderCopy')}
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
          {text('bkashNumber', 'tel')}
          <Field label={labels.bkashKind}>
            <select disabled={!isOwner} className={inputStyle} value={draft.bkashKind} onChange={(event) => setDraft({ ...draft, bkashKind: event.target.value as BkashKind })}>
              {optionsOf('bkashKind')}
            </select>
          </Field>
          {text('shopPhone', 'tel')}
          {text('shopEmail', 'email')}
          {number('lossFactor', !isOwner, true)}
          {number('creditLimit', !isOwner)}
          {number('creditDays', !isOwner, true)}
          <Field label={labels.payCuts}>
            <select disabled={!isOwner} className={inputStyle} value={draft.payCuts} onChange={(event) => setDraft({ ...draft, payCuts: event.target.value })}>
              {optionsOf('payCuts')}
            </select>
          </Field>
        </div>
      </section>
      <section className={card} aria-label="Our promises in numbers">
        <h2 className="heading">Our promises in numbers</h2>
        <p className="mt-1 text-sm text-muted">Only the owner can change these. The pages, the messages and the policies show the new numbers by themselves. Orders that are booked keep their time for a report and at the door.</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {number('claimHours', !isOwner, true)}
          {number('answerHours', !isOwner, true)}
          {number('searchHours', !isOwner, true)}
          {number('doorWaitMinutes', !isOwner, true)}
          {number('refundDays', !isOwner, true)}
        </div>
      </section>
      {/* In sight as soon as something was changed, wherever on the page that was */}
      {(Object.keys(first) as (keyof typeof first)[]).some((key) => draft[key] !== first[key]) ? (
        <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface py-2.5 pl-5 pr-2.5 shadow-dock">
          <p className="font-bold">Not saved yet</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={plainButton} disabled={busy} onClick={() => setDraft(first)}>
              Undo
            </button>
            <button type="submit" className={mainButton} disabled={busy}>
              Save
            </button>
          </div>
        </div>
      ) : null}
    </form>
    {/* Beside the form: a form in a form does not work */}
    {asked ? <BeforeSaving changes={asked} busy={busy} onSave={save} onClose={() => setAsked(null)} /> : null}
    </>
  )
}
