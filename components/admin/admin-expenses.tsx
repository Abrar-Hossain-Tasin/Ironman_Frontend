'use client'

import { Fragment, useCallback, useEffect, useState, type FormEvent } from 'react'
import { useLocale } from 'next-intl'
import { AmountInput } from '@/components/ui/amount-input'
import { DateInput } from '@/components/ui/date-input'
import { Dialog, Field, inputStyle, mainButton, plainButton, ReasonField, WordsInput } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Sure } from '@/components/ui/sure'
import { apiFetch } from '@/lib/api'
import { addDays, dayOf, dayText, momentText, today } from '@/lib/days'
import { isFarFromNormal, payFrom, placeNames } from '@/lib/money'
import { inLanguage } from '@/lib/shop'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { cn, formatBdt } from '@/lib/utils'
import type { ExpenseResponse, MoneyPlace, StaffName } from '@/types/money'
import type { ListWord } from '@/types/shop'

/** Wages without a note say for which days they are. The shop has written this itself, so it has its Bangla. */
const isPeriod = (description: string) => /^\d{1,2} [A-Z][a-z]{2} \d{4} to \d{1,2} [A-Z][a-z]{2} \d{4}$/.test(description)

/** Soap, petrol and everything else that is paid, with the name of the person who took the money. */
export function AdminExpenses() {
  const language = useLocale()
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
  const byKind = [...new Map(counted.map((one) => [one.kind, inLanguage(language, one.kindName, one.kindNameBn)]))].map(([kind, name]) => ({ name, sum: counted.filter((one) => one.kind === kind).reduce((all, one) => all + one.amount, 0) }))

  return (
    <section className="card p-5 sm:p-6" aria-label="Expenses">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="dates">
          <Field label="From">
            <DateInput className="mt-1.5" value={from} max={until} onChange={(event) => event.target.value && setFrom(event.target.value)} />
          </Field>
          <Field label="Until">
            <DateInput className="mt-1.5" value={until} min={from} max={today()} onChange={(event) => event.target.value && setUntil(event.target.value)} />
          </Field>
        </div>
        <button type="button" className={mainButton} onClick={() => setAdding(true)}>
          Record an expense
        </button>
      </div>
      {error ? <LoadError text={error} onRetry={load} /> : null}
      {!expenses && !error ? <TableSkeleton rows={4} /> : null}
      {expenses ? (
        <p className="mt-4 text-ironman-navy">
          Total <strong>{formatBdt(counted.reduce((all, one) => all + one.amount, 0))}</strong>
          <span className="text-sm text-muted">
            {byKind.map((one, index) => (
              <Fragment key={one.name}>
                {index ? ', ' : ': '}
                <span translate="no">{one.name}</span> <span>{formatBdt(one.sum)}</span>
              </Fragment>
            ))}
          </span>
        </p>
      ) : null}
      <ul className="lines mt-2">
        {expenses?.map((one) => (
          <li key={one.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
            <div className="text-sm text-muted">
              <p className={cn('text-base font-bold text-ironman-navy', one.struck && 'line-through')}>
                <span>{formatBdt(one.amount)}</span> <span translate="no">{inLanguage(language, one.kindName, one.kindNameBn)}</span>: {isPeriod(one.description) ? <span>{one.description}</span> : <span translate="no">{one.description}</span>}
              </p>
              <p>
                {one.kind === 'shortage' ? (
                  <span>Missing at the envelope</span>
                ) : (
                  <>
                    <span>{placeNames[one.paidFrom]}</span>
                    <span>
                      , taken by <span translate="no">{one.takenBy}</span>
                    </span>
                  </>
                )}
                {one.from && one.until ? <span>{`, for ${dayText(one.from, false)} to ${dayText(one.until, false)}`}</span> : null}
              </p>
              <p>
                {momentText(one.at)}, written by {one.paidBy}
              </p>
              {one.struck ? <p className="font-bold">Does not count: “{one.struck}” ({one.struckBy})</p> : null}
            </div>
            {!one.struck && one.kind !== 'shortage' ? (
              <button type="button" className={plainButton} aria-label={`Incorrect entry: ${one.description}, ${formatBdt(one.amount)}`} onClick={() => setWrong(one)}>
                Incorrect entry
              </button>
            ) : null}
          </li>
        ))}
        {expenses?.length === 0 ? <li className="py-3">No entries for these dates.</li> : null}
      </ul>
      {adding ? <NewExpense onDone={() => (setAdding(false), void load())} onClose={() => setAdding(false)} /> : null}
      {wrong ? <StrikeOut expense={wrong} onDone={() => (setWrong(null), void load())} onClose={() => setWrong(null)} /> : null}
    </section>
  )
}

function NewExpense({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const language = useLocale()
  const [staff, setStaff] = useState<StaffName[]>([])
  const [kinds, setKinds] = useState<ListWord[]>([])
  const [kind, setKind] = useState('')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [paidFrom, setPaidFrom] = useState<MoneyPlace>('shop_cash')
  const [takenBy, setTakenBy] = useState('')
  const [name, setName] = useState('')
  const [lately, setLately] = useState<ExpenseResponse[]>([])
  const { busy, run } = useAction()

  useEffect(() => {
    apiFetch<ListWord[]>('/admin/expenses/kinds').then(setKinds, () => {})
    apiFetch<StaffName[]>('/admin/expenses/people').then(setStaff, () => {})
    apiFetch<ExpenseResponse[]>(`/admin/expenses?from=${addDays(today(), -60)}&until=${today()}`).then(setLately, () => {})
  }, [])

  const same = (one: string | null, other: string) => (one ?? '').trim().toLowerCase() === other.trim().toLowerCase()
  const who = takenBy ? (staff.find((one) => one.id === takenBy)?.name ?? '') : name
  const sameKind = lately.filter((one) => !one.struck && one.kind === kind).map((one) => one.amount)
  const isFar = isFarFromNormal(Number(amount), sameKind, 20_000)
  const lastWeek = addDays(today(), -7)
  const before = lately.find((one) => !one.struck && dayOf(one.at) >= lastWeek && one.amount === Number(amount) && ((description.trim() && same(one.description, description)) || (who.trim() && same(one.takenBy, who))))

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch('/admin/expenses', { method: 'POST', body: { kind, description: description.trim(), amount: Number(amount), paidFrom, takenById: takenBy || null, takenByName: takenBy ? null : name.trim() } })
      onDone()
    }, 'Written down')
  }

  return (
    <Dialog title="Record an expense" save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={save} onClose={onClose}>
      <Field label="Category">
        <select className={inputStyle} required value={kind} onChange={(event) => setKind(event.target.value)}>
          <option value="">Please choose</option>
          {kinds.map((one) => (
            <option key={one.code} value={one.code} translate="no">
              {inLanguage(language, one.name, one.nameBn)}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Purpose and receipt number">
        <WordsInput maxLength={300} value={description} onChange={(event) => setDescription(event.target.value)} />
      </Field>
      <Field label="Amount in taka">
        <AmountInput min={0.01} className={inputStyle} value={amount} onChange={(event) => setAmount(event.target.value)} />
      </Field>
      <PaidFrom value={paidFrom} onChange={setPaidFrom} />
      <Field label="Paid to">
        <select className={inputStyle} value={takenBy} onChange={(event) => setTakenBy(event.target.value)}>
          <option value="">Someone else, for example a supplier</option>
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
      {isFar ? (
        <Sure key={amount}>
          {sameKind.length ? `Yes, ${formatBdt(Number(amount))} is right. The highest one of this kind in 60 days was ${formatBdt(Math.max(...sameKind))}.` : `Yes, ${formatBdt(Number(amount))} is right. That is a lot for one expense.`}
        </Sure>
      ) : null}
      {before ? (
        <Sure key={before.id}>
          Yes, this is one more expense. {formatBdt(before.amount)} for “{before.description}” is written down already: {momentText(before.at)}, taken by {before.takenBy}.
        </Sure>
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
      <p>The entry will no longer count and the money returns to where it was. It stays in the list for reference. Then add the correct entry.</p>
      <ReasonField label="What is wrong?" value={reason} onChange={setReason} often={['Wrong amount', 'Recorded twice']} />
    </Dialog>
  )
}
