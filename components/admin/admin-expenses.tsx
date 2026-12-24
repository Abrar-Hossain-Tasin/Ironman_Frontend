'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Dialog, Field, inputStyle, mainButton, plainButton, ReasonField } from '@/components/ui/form'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { addDays, dayText, momentText, today } from '@/lib/days'
import { amountInput, expenseNames, payFrom, placeNames } from '@/lib/money'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { cn, formatBdt } from '@/lib/utils'
import type { ExpenseKind, ExpenseResponse, MoneyPlace, StaffName } from '@/types/money'

/** What can be written down here. Wages have their own page, and missing cash is decided on the page of the cash. */
const kinds: ExpenseKind[] = ['supplies', 'petrol_and_calls', 'overtime', 'repair', 'other']

/** Soap, petrol and everything else that is paid, with the name of the person who took the money. */
export function AdminExpenses() {
  const [from, setFrom] = useState(() => addDays(today(), -6))
  const [until, setUntil] = useState(today)
  const [expenses, setExpenses] = useState<ExpenseResponse[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [wrong, setWrong] = useState<ExpenseResponse | null>(null)

  const load = useCallback(async () => {
    try {
      setExpenses(await apiFetch<ExpenseResponse[]>(`/admin/expenses?from=${from}&until=${until}`))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The expenses could not be loaded.')
    }
  }, [from, until])
  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 60, !adding && !wrong)

  const counted = (expenses ?? []).filter((one) => !one.struck)
  const byKind = Object.entries(expenseNames)
    .map(([kind, name]) => ({ name, sum: counted.filter((one) => one.kind === kind).reduce((all, one) => all + one.amount, 0) }))
    .filter((one) => one.sum > 0)

  return (
    <section className="rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft" aria-label="Expenses">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap gap-3">
          <Field label="From">
            <input type="date" className={inputStyle} value={from} max={until} onChange={(event) => event.target.value && setFrom(event.target.value)} />
          </Field>
          <Field label="Until">
            <input type="date" className={inputStyle} value={until} min={from} max={today()} onChange={(event) => event.target.value && setUntil(event.target.value)} />
          </Field>
        </div>
        <button type="button" className={mainButton} onClick={() => setAdding(true)}>
          Write down an expense
        </button>
      </div>
      {error ? <p className="mt-4 font-semibold text-ironman-red">{error}</p> : null}
      {!expenses && !error ? <TableSkeleton rows={4} /> : null}
      {expenses ? (
        <p className="mt-4 text-ironman-navy">
          Together <strong>{formatBdt(counted.reduce((all, one) => all + one.amount, 0))}</strong>
          <span className="text-sm text-gray-700">{byKind.length ? `: ${byKind.map((one) => `${one.name} ${formatBdt(one.sum)}`).join(', ')}` : ''}</span>
        </p>
      ) : null}
      <ul className="mt-2 divide-y divide-ironman-navy-100">
        {expenses?.map((one) => (
          <li key={one.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
            <div className="text-sm text-gray-700">
              <p className={cn('text-base font-semibold text-ironman-navy', one.struck && 'line-through')}>
                {formatBdt(one.amount)} {expenseNames[one.kind]}: {one.description}
              </p>
              <p>
                {one.kind === 'shortage' ? 'Missing at the envelope' : `${placeNames[one.paidFrom]}, taken by ${one.takenBy}`}
                {one.from && one.until ? `, for ${dayText(one.from, false)} to ${dayText(one.until, false)}` : ''}. {momentText(one.at)}, written by {one.paidBy}
              </p>
              {one.struck ? <p className="font-semibold">Does not count: “{one.struck}” ({one.struckBy})</p> : null}
            </div>
            {!one.struck && one.kind !== 'shortage' ? (
              <button type="button" className={plainButton} aria-label={`Strike out: ${one.description}, ${formatBdt(one.amount)}`} onClick={() => setWrong(one)}>
                It is wrong
              </button>
            ) : null}
          </li>
        ))}
        {expenses?.length === 0 ? <li className="py-3 text-gray-700">Nothing on these days.</li> : null}
      </ul>
      {adding ? <NewExpense onDone={() => (setAdding(false), void load())} onClose={() => setAdding(false)} /> : null}
      {wrong ? <StrikeOut expense={wrong} onDone={() => (setWrong(null), void load())} onClose={() => setWrong(null)} /> : null}
    </section>
  )
}

function NewExpense({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const [staff, setStaff] = useState<StaffName[]>([])
  const [kind, setKind] = useState<ExpenseKind>('supplies')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [paidFrom, setPaidFrom] = useState<MoneyPlace>('shop_cash')
  const [takenBy, setTakenBy] = useState('')
  const [name, setName] = useState('')
  const { busy, run } = useAction()

  useEffect(() => {
    apiFetch<StaffName[]>('/admin/expenses/people').then(setStaff, () => {})
  }, [])

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch('/admin/expenses', { method: 'POST', body: { kind, description: description.trim(), amount: Number(amount), paidFrom, takenById: takenBy || null, takenByName: takenBy ? null : name.trim() } })
      onDone()
    }, 'Written down')
  }

  return (
    <Dialog title="Write down an expense" save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={save} onClose={onClose}>
      <Field label="What kind">
        <select className={inputStyle} value={kind} onChange={(event) => setKind(event.target.value as ExpenseKind)}>
          {kinds.map((one) => (
            <option key={one} value={one}>
              {expenseNames[one]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="What for, and the number of the slip">
        <input className={inputStyle} required maxLength={300} value={description} onChange={(event) => setDescription(event.target.value)} />
      </Field>
      <Field label="Amount in taka">
        <input {...amountInput} min={0.01} className={inputStyle} value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
      <PaidFrom value={paidFrom} onChange={setPaidFrom} />
      <Field label="Who took the money">
        <select className={inputStyle} value={takenBy} onChange={(event) => setTakenBy(event.target.value)}>
          <option value="">Somebody else, for example a shop</option>
          {staff.map((one) => (
            <option key={one.id} value={one.id}>
              {one.name}
            </option>
          ))}
        </select>
      </Field>
      {takenBy === '' ? (
        <Field label="Name">
          <input className={inputStyle} required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} />
        </Field>
      ) : null}
    </Dialog>
  )
}

export function PaidFrom({ value, onChange }: { value: MoneyPlace; onChange: (place: MoneyPlace) => void }) {
  return (
    <Field label="Paid from">
      <select className={inputStyle} value={value} onChange={(event) => onChange(event.target.value as MoneyPlace)}>
        {payFrom.map(([place, name]) => (
          <option key={place} value={place}>
            {name}
          </option>
        ))}
      </select>
    </Field>
  )
}

/** The wrong line stays readable, and the right one is written down again. */
function StrikeOut({ expense, onDone, onClose }: { expense: ExpenseResponse; onDone: () => void; onClose: () => void }) {
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch(`/admin/expenses/${expense.id}/strike-out`, { method: 'PUT', body: { reason: reason.trim() } })
      onDone()
    }, 'Struck out')
  }

  return (
    <Dialog title={`${formatBdt(expense.amount)}: ${expense.description}`} save={busy ? 'Saving…' : 'Strike it out'} busy={busy || !reason.trim()} onSubmit={save} onClose={onClose}>
      <p className="text-gray-700">It does not count any more, and the money is back where it was. The line stays in the list. Then write down the right one.</p>
      <ReasonField label="What is wrong?" value={reason} onChange={setReason} often={['Wrong amount', 'Written down twice']} />
    </Dialog>
  )
}
