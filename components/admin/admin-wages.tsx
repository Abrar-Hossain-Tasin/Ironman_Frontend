'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { PayCuts } from '@/components/claims/pay-cuts'
import { PaidFrom } from '@/components/admin/admin-expenses'
import { Dialog, Field, inputStyle, mainButton } from '@/components/ui/form'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { addDays, dayText, momentText, today } from '@/lib/days'
import { amountInput } from '@/lib/money'
import { pieces } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { formatBdt, statusLabel } from '@/lib/utils'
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

  const load = useCallback(async () => {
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
    <section className="space-y-4" aria-label="Wages">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="From">
          <input type="date" className={inputStyle} value={from} max={until} onChange={(event) => event.target.value && setDays([event.target.value, until])} />
        </Field>
        <Field label="Until">
          <input type="date" className={inputStyle} value={until} min={from} max={today()} onChange={(event) => event.target.value && setDays([from, event.target.value])} />
        </Field>
        {usualDays().map(([name, first, last]) => (
          <button key={name} type="button" className="focus-ring tap-target rounded-full border border-ironman-navy-100 bg-white px-3 py-2 text-sm text-ironman-navy" onClick={() => setDays([first, last])}>
            {name}
          </button>
        ))}
      </div>
      {error ? <p className="font-semibold text-ironman-red">{error}</p> : null}
      {!wages && !error ? <TableSkeleton rows={5} /> : null}
      <ul className="space-y-3">
        {wages?.map((wage) => (
          <li key={wage.personId} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-ironman-navy-100 bg-white p-4 shadow-soft" aria-label={wage.name}>
            <div className="text-sm text-gray-700">
              <p className="text-lg font-bold text-ironman-navy">
                {wage.name} <span className="text-sm font-normal text-gray-600">{statusLabel(wage.role)}</span>
              </p>
              {wage.earned !== null && wage.pieces !== null ? (
                <p>
                  {pieces(wage.pieces)} accepted, that is <strong className="text-ironman-navy">{formatBdt(wage.earned)}</strong>
                </p>
              ) : null}
              {wage.cut ? <p className="font-semibold text-ironman-navy">{formatBdt(wage.cut)} less, the owner has decided it.</p> : null}
              {wage.withoutRate ? <p className="font-semibold text-yellow-800">No rate yet for {pieces(wage.withoutRate)}. The owner sets the rates first.</p> : null}
              {wage.paid.map((paid) => (
                <p key={paid.at}>
                  Paid {formatBdt(paid.amount)} for {dayText(paid.from, false)} to {dayText(paid.until, false)}, {momentText(paid.at)}, by {paid.paidBy}
                  {paid.receivedAt ? <span className="font-semibold text-green-700"> {wage.name} says: I got it, {momentText(paid.receivedAt)}</span> : paid.notReceived ? <span className="block font-semibold text-ironman-red">{wage.name} did not get it: “{paid.notReceived}”</span> : null}
                </p>
              ))}
            </div>
            <div className="text-right">
              {wage.left !== null ? <p className="font-bold text-ironman-navy">{wage.left > 0 ? `${formatBdt(wage.left)} not paid yet` : wage.withoutRate ? 'The rate is missing' : wage.pieces ? 'Everything is paid' : 'Nothing to pay'}</p> : null}
              {wage.personId === me ? (
                <p className="text-sm text-gray-600">The owner writes down your own.</p>
              ) : wage.left === null || wage.left > 0 ? (
                <button type="button" className={`${mainButton} mt-2`} aria-label={`Pay ${wage.name}`} onClick={() => setPaying(wage)}>
                  Paid
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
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

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onDone(await apiFetch<WageResponse[]>('/admin/wages', { method: 'POST', body: { personId: wage.personId, from, until, amount: Number(amount), paidFrom, note: note.trim() || null } }))
    }, `${wage.name} is paid`)
  }

  return (
    <Dialog title={`Pay for ${wage.name}`} save={busy ? 'Saving…' : 'It is paid'} busy={busy} onSubmit={save} onClose={onClose}>
      <p className="text-gray-700">
        For {dayText(from, false)} to {dayText(until, false)}. Write it down when the money was given. {wage.role === 'washer' ? '' : `${wage.name} gets a message with the amount.`}
      </p>
      <Field label={wage.left !== null ? `Amount in taka, at most ${formatBdt(wage.left)}` : 'Amount in taka'}>
        <input {...amountInput} min={0.01} max={wage.left ?? undefined} className={inputStyle} value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
      <PaidFrom value={paidFrom} onChange={setPaidFrom} />
      <Field label="Note (optional)">
        <input className={inputStyle} maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} />
      </Field>
    </Dialog>
  )
}
