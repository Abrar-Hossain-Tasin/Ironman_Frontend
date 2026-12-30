'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { MyPayCuts } from '@/components/claims/my-pay-cuts'
import { MyPay } from '@/components/money/my-pay'
import { ChooseIroner } from '@/components/shop/choose-ironer'
import { Choice } from '@/components/ui/choice'
import { DateInput } from '@/components/ui/date-input'
import { Dialog, Field, plainButton, ReasonField } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { addDays, clockText, dayText, today } from '@/lib/days'
import { pieces } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { formatBdt } from '@/lib/utils'
import type { IroningCheck, IroningCount } from '@/types'

/** What the packer has accepted. For the ironer the own count, for the shop and the office the one of everybody. */
export function IroningCounts({ onlyMine = false }: { onlyMine?: boolean }) {
  const [from, setFrom] = useState(() => `${today().slice(0, 8)}01`)
  const [until, setUntil] = useState(today)
  const [counts, setCounts] = useState<IroningCount[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<{ ironer: IroningCount; day: string } | null>(null)

  const load = useCallback(async () => {
    if (!from || !until) return
    try {
      const days = `?from=${from}&until=${until}`
      setCounts(onlyMine ? [await apiFetch<IroningCount>(`/shop/my-count${days}`)] : await apiFetch<IroningCount[]>(`/shop/ironing${days}`))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The count could not be loaded.')
    }
  }, [from, until, onlyMine])

  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 60, !open)

  const now = today()
  const quick: [string, string][] = [['Today', now], ['Last 7 days', addDays(now, -6)], ['This month', `${now.slice(0, 8)}01`]]

  return (
    <section aria-label="Ironing count" className="space-y-5">
      <div className="flex flex-wrap gap-2.5" role="group" aria-label="Which days">
        {quick.map(([name, first]) => (
          <button key={name} type="button" aria-pressed={from === first && until === now} onClick={() => (setFrom(first), setUntil(now))} className={plainButton}>
            {name}
          </button>
        ))}
      </div>
      <div className="dates">
        <Field label="From">
          <DateInput className="mt-1.5" value={from} max={until} onChange={(event) => setFrom(event.target.value)} />
        </Field>
        <Field label="Until">
          <DateInput className="mt-1.5" value={until} min={from} max={today()} onChange={(event) => setUntil(event.target.value)} />
        </Field>
      </div>
      {error ? <LoadError text={error} onRetry={load} /> : null}
      {!counts && !error ? <TableSkeleton rows={3} /> : null}
      {counts?.length === 0 ? <p className="card p-5 font-bold">Nothing was ironed in these days.</p> : null}
      {counts?.map((count) => (
        <article key={count.ironerId} className="card p-5" aria-label={count.ironer}>
          <h2 className="heading">{count.ironer}</h2>
          <p className="text-3xl font-bold">
            {pieces(count.pieces)}
            {count.amount !== null ? <span className="ml-3 text-xl">{formatBdt(count.amount)}</span> : null}
          </p>
          <p className="text-sm text-muted">
            Good, and they count for the pay. {count.sentBack ? `${count.sentBack} came back by the ironer's own fault, so they are not in this number.` : 'Nothing came back by the ironer’s own fault.'}
          </p>
          {count.withoutRate && count.amount !== null ? <p className="mt-1 text-sm font-bold text-warn">No rate yet for {pieces(count.withoutRate)}, so the money is not complete. The owner sets the rates.</p> : null}
          {count.atThePacker ? <p className="mt-1 text-sm font-bold">{pieces(count.atThePacker)} at the packer now, not checked yet and not in this number.</p> : null}
          {count.lines.length ? <Sum lines={count.lines} /> : null}
          <ul className="lines mt-3">
            {count.days.map((day) => (
              <li key={day.day}>
                <button type="button" aria-expanded={open?.ironer.ironerId === count.ironerId && open.day === day.day} className="option my-2 flex min-h-14 w-full items-center justify-between gap-3 px-4 py-2" onClick={() => setOpen(open?.ironer.ironerId === count.ironerId && open.day === day.day ? null : { ironer: count, day: day.day })}>
                  <span className="font-bold">{dayText(day.day)}</span>
                  <span>
                    {pieces(day.pieces)}
                    {day.amount !== null ? `, ${formatBdt(day.amount)}` : ''}
                    {day.sentBack ? `, ${day.sentBack} back` : ''}
                  </span>
                </button>
                {open?.ironer.ironerId === count.ironerId && open.day === day.day ? <Notebook ironer={count} day={day.day} onlyMine={onlyMine} onChanged={load} /> : null}
              </li>
            ))}
          </ul>
        </article>
      ))}
      {onlyMine ? (
        <>
          <MyPayCuts />
          <MyPay />
        </>
      ) : null}
    </section>
  )
}

/** How the money comes together, so that the ironer can check it with a pencil. */
function Sum({ lines }: { lines: IroningCount['lines'] }) {
  return (
    <table className="mt-3 w-full" aria-label="How the money comes together">
      <thead className="text-left text-sm text-muted">
        <tr>
          <th className="py-1 pr-2 font-normal">Item</th>
          <th className="py-1 pr-2 text-right font-normal">Pieces × rate</th>
          <th className="py-1 text-right font-normal">Taka</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line border-y border-line">
        {lines.map((line) => (
          <tr key={`${line.clothing} ${line.rate}`}>
            <td className="py-2 pr-2 [overflow-wrap:anywhere]">{line.clothing}</td>
            <td className="whitespace-nowrap py-2 pr-2 text-right">{line.rate === null ? line.pieces : `${line.pieces} × ${line.rate}`}</td>
            <td className="whitespace-nowrap py-2 text-right font-bold">{line.amount === null ? 'No rate yet' : formatBdt(line.amount)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Piece by piece, to compare with the notebook. */
function Notebook({ ironer, day, onlyMine, onChanged }: { ironer: IroningCount; day: string; onlyMine: boolean; onChanged: () => Promise<void> }) {
  const corrects = useRight('PACK') && !onlyMine
  const [checks, setChecks] = useState<IroningCheck[] | null>(null)
  const [wrong, setWrong] = useState<IroningCheck | null>(null)
  const path = onlyMine ? `/shop/my-count/day?day=${day}` : `/shop/ironing/${ironer.ironerId}?day=${day}`

  const load = useCallback(async () => {
    setChecks(await apiFetch<IroningCheck[]>(path).catch(() => []))
  }, [path])
  useEffect(() => {
    void load()
  }, [load])

  return (
    <ul className="well mb-3 space-y-1 p-4 text-sm">
      {checks?.map((check) => (
        <li key={check.id} className="flex flex-wrap items-center justify-between gap-2">
          <span className={check.struck ? 'line-through' : undefined}>
            <span>{clockText(check.at)}</span> <strong>{check.orderNumber.slice(-4)}</strong> {check.tag ? <span>Tag {check.tag}, </span> : null}
            <span>{check.clothing}</span>
            {check.amount !== null ? <span>, {formatBdt(check.amount)}</span> : null}
            {check.accepted ? null : <span className="block">{check.atFault ? 'Came back, not paid:' : 'Came back, paid:'} “{check.reason}”</span>}
          </span>
          {check.struck ? <span>Does not count: “{check.struck}”</span> : null}
          {corrects && !check.struck ? (
            <button type="button" className={plainButton} aria-label={`Correct ${check.clothing}, ${check.orderNumber}`} onClick={() => setWrong(check)}>
              Correct
            </button>
          ) : null}
        </li>
      ))}
      {wrong ? (
        <Correct
          check={wrong}
          ironer={ironer}
          onDone={async () => {
            setWrong(null)
            await Promise.all([load(), onChanged()])
          }}
          onClose={() => setWrong(null)}
        />
      ) : null}
    </ul>
  )
}

/** The old line stays readable, struck out, with the reason. */
function Correct({ check, ironer, onDone, onClose }: { check: IroningCheck; ironer: IroningCount; onDone: () => Promise<void>; onClose: () => void }) {
  const [what, setWhat] = useState<'ironer' | 'fault' | null>(check.accepted ? 'ironer' : null)
  const [other, setOther] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch(`/shop/ironing/checks/${check.id}/correct`, { method: 'POST', body: { ironerId: what === 'ironer' ? other : null, atFault: what === 'fault' ? !check.atFault : null, reason: reason.trim() } })
      await onDone()
    }, 'Corrected')
  }

  if (what === 'ironer' && !other) return <ChooseIroner title={`Who ironed the ${check.clothing.toLowerCase()}?`} now={ironer.ironerId} busy={busy} onChoose={setOther} onClose={onClose} />
  return (
    <Dialog title={`Correct: ${check.clothing}, ${check.orderNumber.slice(-4)}`} save={busy ? 'Saving…' : 'Save'} busy={busy || !what || !reason.trim()} onSubmit={save} onClose={onClose}>
      {check.accepted ? null : (
        <Choice label="What is wrong here?" options={[['ironer', 'Somebody else ironed it'], ['fault', check.atFault ? `It was not ${ironer.ironer}'s fault` : `It was ${ironer.ironer}'s fault`]]} chosen={what ? [what] : []} onChoose={setWhat} />
      )}
      <ReasonField label="Reason, it stays in the list" value={reason} onChange={setReason} often={['They have shared the work', 'Chosen by mistake']} />
    </Dialog>
  )
}
