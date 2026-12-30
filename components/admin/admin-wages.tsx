'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { PayCuts } from '@/components/claims/pay-cuts'
import { PaidFrom } from '@/components/admin/admin-expenses'
import { AmountInput } from '@/components/ui/amount-input'
import { DateInput } from '@/components/ui/date-input'
import { Dialog, Field, inputStyle, mainButton, plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { RoleNames } from '@/components/ui/role-names'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Sure } from '@/components/ui/sure'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { addDays, dayText, momentText, today } from '@/lib/days'
import { isFarFromNormal } from '@/lib/money'
import { pieces } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { formatBdt } from '@/lib/utils'
import type { MoneyPlace, WageResponse } from '@/types/money'

/** The 1st to the 15th and the 16th to the end, or the whole month. Nobody types days for the normal case. */
function usualDays() {
  const now = today()
  const first = `${now.slice(0, 8)}01`
  const lastMonth = addDays(first, -1)
  return [
    ['This month', first, now],
    ['Last month', `${lastMonth.slice(0, 8)}01`, lastMonth],
    ['Last 7 days', addDays(now, -6), now]
  ] as const
}

/** For ironers the sum is counted: accepted pieces times the rate of their day. For the others it is typed. */
export function AdminWages() {
  const [[from, until], setDays] = useState<readonly [string, string]>(() => [`${today().slice(0, 8)}01`, today()])
  const [wages, setWages] = useState<WageResponse[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [paying, setPaying] = useState<WageResponse | null>(null)
  const me = useAuthStore((state) => state.user?.id)

  const isFuture = until > today()
  // The field does not stop somebody who types the day
  const isBackwards = from > until
  const noDays = isFuture || isBackwards
  const load = useCallback(async () => {
    if (until > today() || from > until) return
    try {
      setWages(await apiFetch<WageResponse[]>(`/admin/wages?from=${from}&until=${until}`))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The wages could not be loaded.')
    }
  }, [from, until])
  useEffect(() => {
    void load()
  }, [load])

  return (
    <section className="space-y-5" aria-label="Wages">
      <div className="flex flex-wrap items-end gap-3">
        <div className="dates">
          <Field label="From">
            <DateInput className="mt-1.5" value={from} max={until} onChange={(event) => event.target.value && setDays([event.target.value, until])} />
          </Field>
          <Field label="Until">
            <DateInput className="mt-1.5" value={until} min={from} max={today()} onChange={(event) => event.target.value && setDays([from, event.target.value])} />
          </Field>
        </div>
        {usualDays().map(([name, first, last]) => (
          <button key={name} type="button" aria-pressed={from === first && until === last} className={`${plainButton} min-h-12`} onClick={() => setDays([first, last])}>
            {name}
          </button>
        ))}
      </div>
      {isFuture ? <p className="note-warn font-bold">Wages are written down for days that are over. Please choose days until today.</p> : null}
      {isBackwards && !isFuture ? <p className="note-warn font-bold">The first day is after the last day. Please change one of them.</p> : null}
      {error && !noDays ? <LoadError text={error} onRetry={load} /> : null}
      {!noDays && !wages && !error ? <TableSkeleton rows={5} /> : null}
      <ul className="space-y-5">
        {(noDays ? [] : wages)?.map((wage) => (
          <li key={wage.personId} className="card flex flex-wrap items-start justify-between gap-3 p-5" aria-label={wage.name}>
            <div className="text-sm text-muted">
              <p className="heading">
                {wage.name} <span className="text-sm font-normal text-muted"><RoleNames person={{ role: 'staff', roles: wage.roles }} /></span>
              </p>
              {wage.earned !== null && wage.pieces !== null ? (
                <p>
                  {pieces(wage.pieces)} accepted, that is <strong>{formatBdt(wage.earned)}</strong>
                </p>
              ) : null}
              {wage.cut ? <p className="font-bold">{formatBdt(wage.cut)} deducted by decision of the owner.</p> : null}
              {wage.withoutRate ? <p className="font-bold text-warn">No rate has been set for {pieces(wage.withoutRate)} yet. The owner needs to set it first.</p> : null}
              {wage.paid.map((paid) => (
                <p key={paid.at}>
                  Paid {formatBdt(paid.amount)} for {dayText(paid.from, false)} to {dayText(paid.until, false)}, {momentText(paid.at)}, by {paid.paidBy}
                  {paid.receivedAt ? <span className="font-bold text-good"> {wage.name} says: I got it, {momentText(paid.receivedAt)}</span> : paid.notReceived ? <span className="block font-bold text-bad">{wage.name} did not get it: “{paid.notReceived}”</span> : null}
                </p>
              ))}
            </div>
            <div className="text-right">
              {wage.left !== null ? <p className="font-bold">{wage.left > 0 ? `${formatBdt(wage.left)} not paid yet` : wage.withoutRate ? 'The rate is missing' : wage.pieces ? 'Everything is paid' : 'Nothing to pay'}</p> : null}
              {wage.personId === me ? (
                <p className="text-sm text-muted">Your own wages are recorded by the owner.</p>
              ) : wage.left === null || wage.left > 0 ? (
                <button type="button" className={`${wage.left ? mainButton : plainButton} mt-2`} aria-label={`Write down the payment: ${wage.name}`} onClick={() => setPaying(wage)}>
                  Write down the payment
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted">
        A payment is wrong? Strike it out on the page{' '}
        <Link href="/admin/expenses" className="link">
          Expenses
        </Link>
        , then write it down again here.
      </p>
      <PayCuts />
      {paying ? <PayWage wage={paying} from={from} until={until} onDone={(next) => (setWages(next), setPaying(null))} onClose={() => setPaying(null)} /> : null}
    </section>
  )
}

function PayWage({ wage, from, until, onDone, onClose }: { wage: WageResponse; from: string; until: string; onDone: (wages: WageResponse[]) => void; onClose: () => void }) {
  const [amount, setAmount] = useState(wage.left !== null ? String(wage.left) : '')
  const [paidFrom, setPaidFrom] = useState<MoneyPlace>('shop_cash')
  const [note, setNote] = useState('')
  const { busy, run } = useAction()
  const before = wage.paid.filter((paid) => paid.from <= until && paid.until >= from)
  const amounts = wage.paid.map((paid) => paid.amount)
  const highest = amounts.length ? Math.max(...amounts) : 0
  // What an ironer earns is counted, and more than that is refused anyway
  const isFar = wage.left === null && isFarFromNormal(Number(amount), amounts, 50_000)

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onDone(await apiFetch<WageResponse[]>('/admin/wages', { method: 'POST', body: { personId: wage.personId, from, until, amount: Number(amount), paidFrom, note: note.trim() || null } }))
    }, `${wage.name} is paid`)
  }

  return (
    <Dialog title={`Pay the wage of ${wage.name}`} save={busy ? 'Saving…' : 'It is paid'} busy={busy} onSubmit={save} onClose={onClose}>
      <p>
        {`For ${dayText(from, false)} to ${dayText(until, false)}.`} <span>Record this only after the money has been paid.</span> {wage.roles.every((role) => role.key === 'washer') ? null : <span>{`${wage.name} gets a message with the amount.`}</span>}
      </p>
      <Field label={wage.left !== null ? `Amount in taka, at most ${formatBdt(wage.left)}` : 'Amount in taka'}>
        <AmountInput min={0.01} max={wage.left ?? undefined} className={inputStyle} value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
      {before.length && wage.left === null ? (
        <Sure>
          Yes, this is one more payment. {before.map((one) => formatBdt(one.amount)).join(' + ')} is written down for these days already.
        </Sure>
      ) : null}
      {isFar ? (
        <Sure key={amount}>
          {highest ? `Yes, ${formatBdt(Number(amount))} is right. The highest payment to ${wage.name} so far was ${formatBdt(highest)}.` : `Yes, ${formatBdt(Number(amount))} is right. That is a lot for one wage.`}
        </Sure>
      ) : null}
      <PaidFrom value={paidFrom} onChange={setPaidFrom} />
      <Field label="Note (optional)">
        <input className={inputStyle} maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} />
      </Field>
    </Dialog>
  )
}
