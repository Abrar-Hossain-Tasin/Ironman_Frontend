'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { ChangeList } from '@/components/ui/change-list'
import { Field, inputStyle, mainButton, ReasonField } from '@/components/ui/form'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { useAction } from '@/lib/use-action'
import { localPhone } from '@/lib/utils'
import type { BkashKind, NumbersResponse } from '@/types'

const card = 'rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft'

/** Delivery charge and the like. Orders that are booked keep the numbers they were booked with. */
export function ShopNumbers() {
  const [numbers, setNumbers] = useState<NumbersResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    apiFetch<NumbersResponse>('/admin/numbers').then(setNumbers, (err) => setError(err instanceof Error ? err.message : 'The numbers could not be loaded.'))
  }, [])

  if (!numbers) return error ? <p className="font-semibold text-ironman-red">{error}</p> : <TableSkeleton rows={6} />
  return (
    <div className="space-y-6">
      <NumbersForm key={numbers.changes[0]?.at ?? 'first'} numbers={numbers} onSaved={setNumbers} />
      <ChangeList changes={numbers.changes} />
    </div>
  )
}

function NumbersForm({ numbers, onSaved }: { numbers: NumbersResponse; onSaved: (numbers: NumbersResponse) => void }) {
  const isOwner = useAuthStore((state) => state.user?.role) === 'owner'
  const [draft, setDraft] = useState(() => ({
    deliveryCharge: String(numbers.deliveryCharge),
    freeDeliveryFrom: String(numbers.freeDeliveryFrom),
    extraTripCharge: String(numbers.extraTripCharge),
    changeAmount: String(numbers.changeAmount),
    creditLimit: String(numbers.creditLimit),
    creditDays: String(numbers.creditDays),
    lossFactor: String(numbers.lossFactor),
    bkashNumber: localPhone(numbers.bkashNumber),
    bkashKind: numbers.bkashKind ?? 'payment',
    shopPhone: localPhone(numbers.shopPhone),
    shopEmail: numbers.shopEmail ?? '',
    payCuts: numbers.payCutsAllowed ? 'on' : 'off'
  }))
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const { bkashNumber, bkashKind, shopPhone, shopEmail, payCuts, ...rest } = draft
      const amounts = Object.fromEntries(Object.entries(rest).map(([key, value]) => [key, Number(value)]))
      onSaved(await apiFetch<NumbersResponse>('/admin/numbers', { method: 'PUT', body: { ...amounts, bkashNumber, bkashKind, shopPhone, shopEmail, payCutsAllowed: payCuts === 'on', reason: reason.trim() } }))
    }, 'Saved. It counts for new orders')
  }

  const number = (key: keyof typeof draft, label: string, off = false, step = '0.01') => (
    <Field label={label}>
      <input type="number" inputMode="decimal" min={0} step={step} required disabled={off} className={`${inputStyle} disabled:opacity-60`} value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} />
    </Field>
  )
  const text = (key: keyof typeof draft, label: string, type: string) => (
    <Field label={label}>
      <input type={type} maxLength={200} disabled={!isOwner} className={`${inputStyle} disabled:opacity-60`} value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} />
    </Field>
  )
  return (
    <form onSubmit={save} className="space-y-6">
      <section className={card} aria-label="Delivery">
        <h2 className="text-lg font-bold text-ironman-navy">Delivery and change</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {number('deliveryCharge', 'Pickup and return together, in taka')}
          {number('freeDeliveryFrom', 'Free from so much work, in taka')}
          {number('extraTripCharge', 'Third trip after two missed ones, in taka')}
          {number('changeAmount', 'Change for a delivery man in the morning, in taka')}
        </div>
      </section>
      <section className={card} aria-label="Only the owner">
        <h2 className="text-lg font-bold text-ironman-navy">Only the owner changes these</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {text('bkashNumber', 'bKash number that customers pay to', 'tel')}
          <Field label="What customers choose in the bKash app">
            <select disabled={!isOwner} className={`${inputStyle} disabled:opacity-60`} value={draft.bkashKind} onChange={(event) => setDraft({ ...draft, bkashKind: event.target.value as BkashKind })}>
              <option value="send_money">Send Money, for a personal number</option>
              <option value="payment">Payment, for a merchant number</option>
            </select>
          </Field>
          {text('shopPhone', 'Phone number of the shop', 'tel')}
          {text('shopEmail', 'E-mail address of the shop', 'email')}
          {number('lossFactor', 'Lost or ruined piece: at most so many times its price', !isOwner, '1')}
          {number('creditLimit', 'Credit that the operations admin may give for one order, in taka', !isOwner)}
          {number('creditDays', 'Days that a credit can be used', !isOwner, '1')}
          <Field label="Cuts from a pay, for damage or missing money">
            <select disabled={!isOwner} className={`${inputStyle} disabled:opacity-60`} value={draft.payCuts} onChange={(event) => setDraft({ ...draft, payCuts: event.target.value })}>
              <option value="off">Off. The shop bears the loss</option>
              <option value="on">On. A lawyer has said what is allowed</option>
            </select>
          </Field>
        </div>
      </section>
      <section className={card} aria-label="Save">
        <ReasonField value={reason} onChange={setReason} often={['Costs went up', 'New number', 'Offer for new customers']} />
        <button type="submit" className={`${mainButton} mt-4`} disabled={busy}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </section>
    </form>
  )
}
