'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { AskAboutEnvelope } from '@/components/claims/ask-about-envelope'
import { EnvelopeCard } from '@/components/money/envelope-card'
import { Places } from '@/components/money/places'
import { AmountInput, amountProblem } from '@/components/ui/amount-input'
import { Dialog, Field, inputStyle, mainButton, plainButton, ReasonField } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Sure } from '@/components/ui/sure'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { dayText, momentText } from '@/lib/days'
import { placeNames } from '@/lib/money'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { formatBdt } from '@/lib/utils'
import type { PaymentResponse } from '@/types'
import type { CashMan, CashOfficeResponse, DayToClose, EnvelopeResponse } from '@/types/money'

const card = 'card p-5 sm:p-6'

type Open = { what: 'count' | 'explain' | 'recount'; envelope: EnvelopeResponse } | { what: 'change' | 'take-off'; man: CashMan } | { what: 'move' } | { what: 'close'; day: DayToClose }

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

  if (!office) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={6} />

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-6">
        {office.days.length === 0 ? <p className={`${card} font-bold text-ironman-navy`}>All days are closed.</p> : null}
        {office.days.map((day) => (
          <section key={day.day} className={card} aria-label={`Day ${dayText(day.day)}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="heading">{dayText(day.day)}</h2>
              {day.canClose ? (
                <button type="button" className={mainButton} onClick={() => setOpen({ what: 'close', day })}>
                  Close this day
                </button>
              ) : null}
            </div>
            {day.stillOpen.length ? (
              <ul className="mt-2 list-inside list-disc text-sm text-muted">
                {day.stillOpen.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm font-bold text-good">All cash is counted, verified and explained.</p>
            )}
            {day.bkashToCheck > 0 ? (
              <Link href="/admin/payments" className="btn-text mt-2">
                Verify the bKash transactions
              </Link>
            ) : null}
            <ul className="mt-3 space-y-3">
              {day.envelopes.map((envelope) => (
                <EnvelopeCard key={envelope.id} envelope={envelope} title={envelope.man}>
                  <div className="mt-3 flex flex-wrap items-start gap-2">
                    {envelope.counted === null ? (
                      <button type="button" className={mainButton} aria-label={`Count it: ${envelope.man}`} onClick={() => setOpen({ what: 'count', envelope })}>
                        Count it
                      </button>
                    ) : null}
                    {envelope.red ? (
                      <button type="button" className={mainButton} aria-label={`Add an explanation: ${envelope.man}`} onClick={() => setOpen({ what: 'explain', envelope })}>
                        Add an explanation
                      </button>
                    ) : null}
                    {envelope.counted !== null && !envelope.explanation && !envelope.corrected ? (
                      <button type="button" className={plainButton} aria-label={`Typed wrong? ${envelope.man}`} onClick={() => setOpen({ what: 'recount', envelope })}>
                        Typed wrong?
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
        <section className={card} aria-label="Location of the money">
          <h2 className="heading">Current location of the money</h2>
          <Places places={office.places} men={office.men} />
          <button type="button" className={`${plainButton} mt-3`} onClick={() => setOpen({ what: 'move' })}>
            Move money
          </button>
        </section>

        <section className={card} aria-label="Delivery men">
          <h2 className="heading">Delivery men</h2>
          <ul className="lines mt-2">
            {office.men.map((man) => (
              <li key={man.id} className="py-3">
                <p className="flex justify-between gap-3 font-bold">
                  {man.name} <span>{formatBdt(man.onName)}</span>
                </p>
                <p className="text-sm text-muted">
                  {man.change > 0 ? `${formatBdt(man.change)} of it is change. ` : ''}
                  {man.before > 0 ? `${formatBdt(man.before)} is still missing from an earlier envelope. If the money is found, it goes into the next envelope.` : man.before < 0 ? `An earlier envelope contained ${formatBdt(-man.before)} too much.` : ''}
                </p>
                <div className="mt-2 flex flex-wrap gap-3">
                  <button type="button" className={plainButton} aria-label={`Give change to ${man.name}`} onClick={() => setOpen({ what: 'change', man })}>
                    Give change
                  </button>
                  {forgives && man.before !== 0 ? (
                    <button type="button" className={plainButton} aria-label={`Clear the amount for ${man.name}`} onClick={() => setOpen({ what: 'take-off', man })}>
                      Clear the amount
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {office.transfers.length ? (
          <section className={card} aria-label="Recent transfers">
            <h2 className="heading">Transfers in the last 7 days</h2>
            <ul className="lines mt-2 text-sm text-muted">
              {office.transfers.map((one) => (
                <li key={one.id} className="py-2">
                  <strong>{formatBdt(one.amount)}</strong> {placeNames[one.from].toLowerCase()} → {one.person ?? placeNames[one.to].toLowerCase()}. “{one.reason}”, {one.madeBy}, {momentText(one.at)}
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

/** Every other number needs a yes of its own, so the one for 150 does not count for 999999. */
function CountCheck({ amount, expected }: { amount: string; expected: number }) {
  if (amount === '' || amountProblem(amount, { min: 0, whole: true })) return null
  const difference = Number(amount) - expected
  if (difference === 0) return null
  return (
    <>
      <p className="note-warn font-bold" role="status">
        It should contain {formatBdt(expected)}. Please count again before saving.
      </p>
      <Sure key={amount}>{`Yes, I have counted twice: ${formatBdt(Number(amount))}, that is ${formatBdt(Math.abs(difference))} too ${difference < 0 ? 'little' : 'much'}.`}</Sure>
    </>
  )
}

/** For counting it together, order by order. */
function OrdersInIt({ envelope }: { envelope: EnvelopeResponse }) {
  const [payments, setPayments] = useState<PaymentResponse[] | null>(null)
  const { busy, run } = useAction()
  return (
    <div>
      <button
        type="button"
        disabled={busy}
        className={plainButton}
        aria-expanded={payments !== null}
        aria-label={`${payments ? 'Hide the orders' : 'The orders in it'}: ${envelope.man}`}
        onClick={() => (payments ? setPayments(null) : void run(async () => setPayments(await apiFetch<PaymentResponse[]>(`/admin/cash/envelopes/${envelope.id}/payments`))))}
      >
        {payments ? 'Hide the orders' : 'The orders in it'}
      </button>
      {payments ? (
        <ul className="mt-2 text-sm text-muted">
          {payments.length === 0 ? <li>No orders, only change.</li> : null}
          {payments.map((one) => (
            <li key={one.id}>
              <Link href={`/admin/orders/${one.orderId}`} className="link">
                {one.orderNumber}
              </Link>
              , {one.paidBy}, {momentText(one.collectedAt)}: <strong>{formatBdt(one.amount)}</strong>
              {one.state === 'struck_out' ? ' (struck out)' : ''}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

const ways: Record<string, { text: string; from: string; to: string }> = {
  bank: {
    text: 'Cash from the shop to the owner or the bank',
    from: 'shop_cash',
    to: 'owner'
  },
  put_in: {
    text: 'The owner puts cash into the shop',
    from: 'owner',
    to: 'shop_cash'
  },
  bkash_out: {
    text: 'bKash paid out as cash for the shop',
    from: 'bkash',
    to: 'shop_cash'
  },
  bkash_in: {
    text: 'Cash of the shop put into bKash',
    from: 'shop_cash',
    to: 'bkash'
  },
  bkash_owner: {
    text: 'bKash to the owner or the bank',
    from: 'bkash',
    to: 'owner'
  },
  owner_bkash: {
    text: 'The owner puts money into bKash',
    from: 'owner',
    to: 'bkash'
  }
}

function CashDialog({ open, usualChange, onDone, onClose }: { open: Open; usualChange: number; onDone: (office: CashOfficeResponse) => void; onClose: () => void }) {
  const [amount, setAmount] = useState(open.what === 'change' ? String(usualChange) : '')
  const [reason, setReason] = useState('')
  const [way, setWay] = useState('bank')
  const { busy, run } = useAction()
  const send = (path: string, method: 'POST' | 'PUT', body: Record<string, unknown>, done: string) => (event: FormEvent) => {
    event.preventDefault()
    void run(
      async () =>
        onDone(
          await apiFetch<CashOfficeResponse>(`/admin/cash/${path}`, {
            method,
            body
          })
        ),
      done
    )
  }

  if (open.what === 'recount') {
    const { envelope } = open
    return (
      <Dialog title={`Correct the count: ${envelope.man}`} save={busy ? 'Saving…' : 'This is right'} busy={busy || !reason.trim()} onSubmit={send(`envelopes/${envelope.id}/recount`, 'PUT', { amount: Number(amount), reason: reason.trim() }, 'The count is corrected')} onClose={onClose}>
        <p>
          {`${formatBdt(envelope.counted ?? 0)} is saved now.`} <span>Only for a wrong number, and only once. Both numbers stay, and the delivery man and the owner get a message.</span>
        </p>
        <Field label="What was really in it">
          <AmountInput min={0} whole autoFocus className={`${inputStyle} text-xl font-bold`} value={amount} onChange={(event) => setAmount(event.target.value)} />
        </Field>
        <CountCheck amount={amount} expected={envelope.expected} />
        <ReasonField label="What happened?" value={reason} onChange={setReason} often={['Typed a wrong number', 'Counted together once more']} />
      </Dialog>
    )
  }
  if (open.what === 'count') {
    const { envelope } = open
    return (
      <Dialog title={`Envelope of ${envelope.man}`} save={busy ? 'Saving…' : 'I have counted it'} busy={busy} onSubmit={send(`envelopes/${envelope.id}/count`, 'PUT', { amount: Number(amount) }, 'Counted. The delivery man gets the receipt.')} onClose={onClose}>
        <p>The amount written on it is {formatBdt(envelope.amount)}. Please count the actual contents. The count is saved under your name.</p>
        <Field label="Counted">
          <AmountInput min={0} whole autoFocus className={`${inputStyle} text-xl font-bold`} value={amount} onChange={(event) => setAmount(event.target.value)} />
        </Field>
        <CountCheck amount={amount} expected={envelope.expected} />
      </Dialog>
    )
  }
  if (open.what === 'explain') {
    const { envelope } = open
    return (
      <Dialog
        title={`${formatBdt(Math.abs(envelope.difference ?? 0))} ${(envelope.difference ?? 0) < 0 ? 'are missing' : 'are too much'}: ${envelope.man}`}
        save={busy ? 'Saving…' : 'Save the explanation'}
        busy={busy || !reason.trim()}
        onSubmit={send(`envelopes/${envelope.id}/explain`, 'PUT', { reason: reason.trim() }, 'Explained')}
        onClose={onClose}
      >
        <p>First count it together with {envelope.man}. The day can be closed once an explanation is recorded. The amount remains outstanding until it is found or the owner clears it. Nothing is deducted from wages.</p>
        <ReasonField
          label="What happened?"
          value={reason}
          onChange={setReason}
          often={(envelope.difference ?? 0) < 0 ? ['Too much change was given back', 'Counted together, cause not found', 'The customer paid less than recorded'] : ['Too little change was given back', 'Counted together, cause not found', 'The customer paid more than recorded']}
        />
      </Dialog>
    )
  }
  if (open.what === 'change') {
    return (
      <Dialog title={`Change for ${open.man.name}`} save={busy ? 'Saving…' : 'Given'} busy={busy} onSubmit={send('change', 'POST', { personId: open.man.id, amount: Number(amount) }, `${open.man.name} has the change`)} onClose={onClose}>
        <p>Coins and small notes from the shop&apos;s cash. It stands on the name and comes back with the envelope.</p>
        <Field label="Amount in taka">
          <AmountInput min={1} whole className={inputStyle} value={amount} onChange={(event) => setAmount(event.target.value)} />
        </Field>
      </Dialog>
    )
  }
  if (open.what === 'take-off') {
    const { man } = open
    return (
      <Dialog title={`Clear ${formatBdt(Math.abs(man.before))} for ${man.name}?`} save={busy ? 'Saving…' : 'Clear it'} busy={busy || !reason.trim()} onSubmit={send(`men/${man.id}/take-off`, 'POST', { reason: reason.trim() }, 'The amount has been cleared')} onClose={onClose}>
        <p>{man.before > 0 ? 'It is recorded as a shop expense under “Missing cash”. If the money is found later, record it as money from the owner.' : 'It was a surplus, so it stays with the shop, as extra cash without an explanation. If somebody only typed a wrong number, correct the count instead.'}</p>
        <ReasonField label="Reason (visible to the delivery man)" value={reason} onChange={setReason} often={['Cause not found', 'A mistake at the door']} />
      </Dialog>
    )
  }
  if (open.what === 'close') {
    const { day } = open
    return (
      <Dialog title={`Close ${dayText(day.day, false)}?`} save={busy ? 'Saving…' : 'Close the day'} busy={busy} onSubmit={send(`days/${day.day}/close`, 'PUT', { note: reason.trim() || null }, `${dayText(day.day, false)} is closed`)} onClose={onClose}>
        <p>Once closed, the accounts for this day cannot be changed by anyone. Correct any mistake with a new entry on the day it is found.</p>
        <Field label="Note (optional)">
          <input className={inputStyle} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} />
        </Field>
      </Dialog>
    )
  }
  return (
    <Dialog
      title="Move money"
      save={busy ? 'Saving…' : 'Moved'}
      busy={busy || !reason.trim()}
      onSubmit={send(
        'transfers',
        'POST',
        {
          from: ways[way].from,
          to: ways[way].to,
          amount: Number(amount),
          reason: reason.trim()
        },
        'Written down'
      )}
      onClose={onClose}
    >
      <p className="text-sm text-muted">Record this only after the money has actually been moved. This page does not transfer money.</p>
      <Field label="From and to">
        <select className={inputStyle} value={way} onChange={(event) => setWay(event.target.value)}>
          {Object.entries(ways).map(([key, one]) => (
            <option key={key} value={key}>
              {one.text}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Amount in taka">
        <AmountInput min={0.01} className={inputStyle} value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
      <ReasonField label="Purpose" value={reason} onChange={setReason} often={['To the bank', 'For small change']} />
    </Dialog>
  )
}
