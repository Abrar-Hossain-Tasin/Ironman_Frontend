'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { AskAboutEnvelope } from '@/components/claims/ask-about-envelope'
import { EnvelopeCard } from '@/components/money/envelope-card'
import { Places } from '@/components/money/places'
import { Dialog, Field, inputStyle, mainButton, plainButton, ReasonField } from '@/components/ui/form'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { dayText, momentText } from '@/lib/days'
import { amountInput, placeNames } from '@/lib/money'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { formatBdt } from '@/lib/utils'
import type { PaymentResponse } from '@/types'
import type { CashMan, CashOfficeResponse, DayToClose, EnvelopeResponse } from '@/types/money'

const card = 'rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft'

type Open = { what: 'count' | 'explain'; envelope: EnvelopeResponse } | { what: 'change' | 'take-off'; man: CashMan } | { what: 'move' } | { what: 'close'; day: DayToClose }

/** Morning: change. Evening or next morning: count the envelopes, explain differences, close the day. */
export function AdminCash() {
  const forgives = useRight('FORGIVE_SHORTAGE')
  const [office, setOffice] = useState<CashOfficeResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<Open | null>(null)

  const load = useCallback(async () => {
    try {
      setOffice(await apiFetch<CashOfficeResponse>('/admin/cash'))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The cash could not be loaded.')
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 30, !open)

  if (!office) return error ? <p className="font-semibold text-ironman-red">{error}</p> : <TableSkeleton rows={6} />

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-6">
        {office.days.length === 0 ? <p className={`${card} font-semibold text-ironman-navy`}>Every day is closed.</p> : null}
        {office.days.map((day) => (
          <section key={day.day} className={card} aria-label={`Day ${dayText(day.day)}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-ironman-navy">{dayText(day.day)}</h2>
              {day.canClose ? (
                <button type="button" className={mainButton} onClick={() => setOpen({ what: 'close', day })}>
                  Close this day
                </button>
              ) : null}
            </div>
            {day.stillOpen.length ? (
              <ul className="mt-2 list-inside list-disc text-sm text-gray-700">
                {day.stillOpen.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm font-semibold text-green-700">Everything is counted, checked and explained.</p>
            )}
            {day.bkashToCheck > 0 ? (
              <Link href="/admin/payments" className="focus-ring mt-2 inline-block min-h-11 py-2 font-semibold text-ironman-red">
                Check the bKash numbers
              </Link>
            ) : null}
            <ul className="mt-3 space-y-3">
              {day.envelopes.map((envelope) => (
                <EnvelopeCard key={envelope.id} envelope={envelope} title={envelope.man}>
                  <div className="mt-3 flex flex-wrap items-start gap-2">
                    {envelope.counted === null ? (
                      <button type="button" className={mainButton} aria-label={`Count the envelope of ${envelope.man}`} onClick={() => setOpen({ what: 'count', envelope })}>
                        Count it
                      </button>
                    ) : null}
                    {envelope.red ? (
                      <button type="button" className={mainButton} aria-label={`Explain the difference of ${envelope.man}`} onClick={() => setOpen({ what: 'explain', envelope })}>
                        Write the explanation
                      </button>
                    ) : null}
                    <OrdersInIt envelope={envelope} />
                    <AskAboutEnvelope envelope={envelope} />
                  </div>
                </EnvelopeCard>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="space-y-6">
        <section className={card} aria-label="Where the money is">
          <h2 className="font-bold text-ironman-navy">Where the money is now</h2>
          <Places places={office.places} men={office.men} />
          <button type="button" className={`${plainButton} mt-3`} onClick={() => setOpen({ what: 'move' })}>
            Move money
          </button>
        </section>

        <section className={card} aria-label="Delivery men">
          <h2 className="font-bold text-ironman-navy">Delivery men</h2>
          <ul className="mt-2 divide-y divide-ironman-navy-100">
            {office.men.map((man) => (
              <li key={man.id} className="py-3">
                <p className="flex justify-between gap-3 font-semibold text-ironman-navy">
                  {man.name} <span>{formatBdt(man.onName)}</span>
                </p>
                <p className="text-sm text-gray-700">
                  {man.change > 0 ? `${formatBdt(man.change)} of it is change. ` : ''}
                  {man.before > 0 ? `${formatBdt(man.before)} are missing since an earlier envelope. When the money is found, it goes into the next envelope.` : man.before < 0 ? `${formatBdt(-man.before)} were too much in an earlier envelope.` : ''}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className={plainButton} aria-label={`Give change to ${man.name}`} onClick={() => setOpen({ what: 'change', man })}>
                    Give change
                  </button>
                  {forgives && man.before !== 0 ? (
                    <button type="button" className={plainButton} aria-label={`Take it off the name of ${man.name}`} onClick={() => setOpen({ what: 'take-off', man })}>
                      Take it off the name
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {office.transfers.length ? (
          <section className={card} aria-label="Moved in the last days">
            <h2 className="font-bold text-ironman-navy">Moved in the last 7 days</h2>
            <ul className="mt-2 divide-y divide-ironman-navy-100 text-sm text-gray-700">
              {office.transfers.map((one) => (
                <li key={one.id} className="py-2">
                  <strong className="text-ironman-navy">{formatBdt(one.amount)}</strong> {placeNames[one.from].toLowerCase()} → {one.person ?? placeNames[one.to].toLowerCase()}. “{one.reason}”, {one.madeBy}, {momentText(one.at)}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
      {open ? <CashDialog key={open.what} open={open} usualChange={office.usualChange} onDone={(next) => (setOffice(next), setOpen(null))} onClose={() => (setOpen(null), void load())} /> : null}
    </div>
  )
}

/** For counting it together, order by order. */
function OrdersInIt({ envelope }: { envelope: EnvelopeResponse }) {
  const [payments, setPayments] = useState<PaymentResponse[] | null>(null)
  const { busy, run } = useAction()
  return (
    <div>
      <button type="button" disabled={busy} className={plainButton} aria-expanded={payments !== null} aria-label={`Orders in the envelope of ${envelope.man}`} onClick={() => (payments ? setPayments(null) : void run(async () => setPayments(await apiFetch<PaymentResponse[]>(`/admin/cash/envelopes/${envelope.id}/payments`))))}>
        {payments ? 'Hide the orders' : 'The orders in it'}
      </button>
      {payments ? (
        <ul className="mt-2 text-sm text-gray-700">
          {payments.length === 0 ? <li>No orders, only change.</li> : null}
          {payments.map((one) => (
            <li key={one.id}>
              <Link href={`/admin/orders/${one.orderId}`} className="font-semibold text-ironman-red">
                {one.orderNumber}
              </Link>
              , {one.paidBy}, {momentText(one.collectedAt)}: <strong className="text-ironman-navy">{formatBdt(one.amount)}</strong>
              {one.state === 'struck_out' ? ' (struck out)' : ''}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

const ways: Record<string, { text: string; from: string; to: string }> = {
  bank: { text: 'Cash from the shop to the owner or the bank', from: 'shop_cash', to: 'owner' },
  put_in: { text: 'The owner puts cash into the shop', from: 'owner', to: 'shop_cash' },
  bkash_out: { text: 'bKash paid out as cash for the shop', from: 'bkash', to: 'shop_cash' },
  bkash_in: { text: 'Cash of the shop put into bKash', from: 'shop_cash', to: 'bkash' },
  bkash_owner: { text: 'bKash to the owner or the bank', from: 'bkash', to: 'owner' },
  owner_bkash: { text: 'The owner puts money into bKash', from: 'owner', to: 'bkash' }
}

function CashDialog({ open, usualChange, onDone, onClose }: { open: Open; usualChange: number; onDone: (office: CashOfficeResponse) => void; onClose: () => void }) {
  const [amount, setAmount] = useState(open.what === 'change' ? String(usualChange) : '')
  const [reason, setReason] = useState('')
  const [way, setWay] = useState('bank')
  const { busy, run } = useAction()
  const send = (path: string, method: 'POST' | 'PUT', body: Record<string, unknown>, done: string) => (event: FormEvent) => {
    event.preventDefault()
    void run(async () => onDone(await apiFetch<CashOfficeResponse>(`/admin/cash/${path}`, { method, body })), done)
  }

  if (open.what === 'count') {
    const { envelope } = open
    return (
      <Dialog title={`Envelope of ${envelope.man}`} save={busy ? 'Saving…' : 'I have counted it'} busy={busy} onSubmit={send(`envelopes/${envelope.id}/count`, 'PUT', { amount: Number(amount) }, 'Counted. The delivery man gets the receipt.')} onClose={onClose}>
        <p className="text-gray-700">
          {formatBdt(envelope.amount)} are written on it. Please count what is really in it. It is saved with your name and cannot be changed afterwards.
        </p>
        <Field label="Counted">
          <input {...amountInput} min={0} autoFocus className={`${inputStyle} text-xl font-bold`} value={amount} onChange={(event) => setAmount(event.target.value)} />
        </Field>
        {amount !== '' && Number(amount) !== envelope.expected ? (
          <p className="rounded-lg bg-yellow-50 px-3 py-2 font-semibold text-ironman-navy" role="status">
            {formatBdt(envelope.expected)} should be in it. Please count once more before you save.
          </p>
        ) : null}
      </Dialog>
    )
  }
  if (open.what === 'explain') {
    const { envelope } = open
    return (
      <Dialog title={`${formatBdt(Math.abs(envelope.difference ?? 0))} ${(envelope.difference ?? 0) < 0 ? 'are missing' : 'are too much'}: ${envelope.man}`} save={busy ? 'Saving…' : 'Save the explanation'} busy={busy || !reason.trim()} onSubmit={send(`envelopes/${envelope.id}/explain`, 'PUT', { reason: reason.trim() }, 'Explained')} onClose={onClose}>
        <p className="text-gray-700">First count it together with {envelope.man}. With an explanation the day can be closed. The amount stays on the name until it is found, or until the owner takes it off. Nothing is cut from the pay.</p>
        <ReasonField label="What happened?" value={reason} onChange={setReason} often={['Too much change was given back', 'Counted together, nobody can find it', 'The customer paid less than was typed']} />
      </Dialog>
    )
  }
  if (open.what === 'change') {
    return (
      <Dialog title={`Change for ${open.man.name}`} save={busy ? 'Saving…' : 'Given'} busy={busy} onSubmit={send('change', 'POST', { personId: open.man.id, amount: Number(amount) }, `${open.man.name} has the change`)} onClose={onClose}>
        <p className="text-gray-700">Coins and small notes from the shop&apos;s cash. It stands on the name and comes back with the envelope.</p>
        <Field label="Amount in taka">
          <input {...amountInput} min={1} className={inputStyle} value={amount} onChange={(event) => setAmount(event.target.value)} />
        </Field>
      </Dialog>
    )
  }
  if (open.what === 'take-off') {
    const { man } = open
    return (
      <Dialog title={`Take ${formatBdt(Math.abs(man.before))} off the name of ${man.name}?`} save={busy ? 'Saving…' : 'Take it off'} busy={busy || !reason.trim()} onSubmit={send(`men/${man.id}/take-off`, 'POST', { reason: reason.trim() }, 'It does not stand on the name any more')} onClose={onClose}>
        <p className="text-gray-700">{man.before > 0 ? 'The shop carries it as an expense, “Missing cash”. If the money turns up later, write it down as money of the owner.' : 'It was too much, so it stays with the shop.'}</p>
        <ReasonField label="Reason, the delivery man reads it" value={reason} onChange={setReason} often={['Nobody can find it', 'A mistake at the door']} />
      </Dialog>
    )
  }
  if (open.what === 'close') {
    const { day } = open
    return (
      <Dialog title={`Close ${dayText(day.day, false)}?`} save={busy ? 'Saving…' : 'Close the day'} busy={busy} onSubmit={send(`days/${day.day}/close`, 'PUT', { note: reason.trim() || null }, `${dayText(day.day, false)} is closed`)} onClose={onClose}>
        <p className="text-gray-700">Afterwards nothing about the money of this day can be changed, by nobody. A mistake is corrected with a new entry on the day you find it.</p>
        <Field label="Note (optional)">
          <input className={inputStyle} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} />
        </Field>
      </Dialog>
    )
  }
  return (
    <Dialog title="Move money" save={busy ? 'Saving…' : 'Moved'} busy={busy || !reason.trim()} onSubmit={send('transfers', 'POST', { from: ways[way].from, to: ways[way].to, amount: Number(amount), reason: reason.trim() }, 'Written down')} onClose={onClose}>
      <p className="text-sm text-gray-700">Write it down when the money has really moved. This page does not move any money.</p>
      <Field label="From where to where">
        <select className={inputStyle} value={way} onChange={(event) => setWay(event.target.value)}>
          {Object.entries(ways).map(([key, one]) => (
            <option key={key} value={key}>
              {one.text}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Amount in taka">
        <input {...amountInput} min={0.01} className={inputStyle} value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
      <ReasonField label="What for?" value={reason} onChange={setReason} often={['To the bank', 'For small change']} />
    </Dialog>
  )
}
