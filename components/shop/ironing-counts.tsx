'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ChooseIroner } from '@/components/shop/choose-ironer'
import { Choice } from '@/components/ui/choice'
import { Dialog, Field, inputStyle, plainButton, ReasonField } from '@/components/ui/form'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { clockText, dayText, momentText, today } from '@/lib/days'
import { pieces } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { cn, formatBdt } from '@/lib/utils'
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

  return (
    <section aria-label="Ironing count" className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <Field label="From">
          <input type="date" className={inputStyle} value={from} max={until} onChange={(event) => setFrom(event.target.value)} />
        </Field>
        <Field label="Until">
          <input type="date" className={inputStyle} value={until} min={from} max={today()} onChange={(event) => setUntil(event.target.value)} />
        </Field>
      </div>
      {error ? <p className="font-semibold text-ironman-red">{error}</p> : null}
      {!counts && !error ? <TableSkeleton rows={3} /> : null}
      {counts?.length === 0 ? <p className="rounded-lg bg-white p-5 font-semibold text-ironman-navy shadow-soft">Nothing was ironed in these days.</p> : null}
      {counts?.map((count) => (
        <article key={count.ironerId} className="rounded-lg border border-ironman-navy-100 bg-white p-4 shadow-soft" aria-label={count.ironer}>
          <h2 className="text-lg font-bold text-ironman-navy">{count.ironer}</h2>
          <p className="text-3xl font-bold text-ironman-navy">
            {pieces(count.pieces)}
            {count.amount !== null ? <span className="ml-3 text-xl">{formatBdt(count.amount)}</span> : null}
          </p>
          <p className="text-sm text-gray-700">
            Good, and they count for the pay. {count.sentBack ? `${count.sentBack} came back by the ironer's own fault, so they are not in this number.` : 'Nothing came back by the ironer’s own fault.'}
          </p>
          {count.withoutRate && count.amount !== null ? <p className="mt-1 text-sm font-semibold text-yellow-800">No rate yet for {pieces(count.withoutRate)}, so the money is not complete. The owner sets the rates.</p> : null}
          {count.atThePacker ? <p className="mt-1 text-sm font-semibold text-ironman-navy">{pieces(count.atThePacker)} at the packer now, not checked yet and not in this number.</p> : null}
          <ul className="mt-3 divide-y divide-ironman-navy-100">
            {count.days.map((day) => (
              <li key={day.day}>
                <button type="button" className="focus-ring tap-target flex w-full items-center justify-between gap-3 py-2 text-left" onClick={() => setOpen(open?.ironer.ironerId === count.ironerId && open.day === day.day ? null : { ironer: count, day: day.day })}>
                  <span className="font-semibold text-ironman-navy">{dayText(day.day)}</span>
                  <span className="text-gray-700">
                    {pieces(day.pieces)}
                    {day.amount !== null ? `, ${formatBdt(day.amount)}` : ''}
                    {day.sentBack ? `, ${day.sentBack} back` : ''}
                  </span>
                </button>
                {open?.ironer.ironerId === count.ironerId && open.day === day.day ? <Notebook ironer={count} day={day.day} onlyMine={onlyMine} onChanged={load} /> : null}
              </li>
            ))}
          </ul>
          {count.paid.length ? (
            <div className="mt-3 border-t border-ironman-navy-100 pt-3 text-sm text-gray-700">
              <h3 className="font-bold text-ironman-navy">What you were paid</h3>
              <ul>
                {count.paid.map((one) => (
                  <li key={one.at}>
                    <strong className="text-ironman-navy">{formatBdt(one.amount)}</strong> for {dayText(one.from, false)} to {dayText(one.until, false)}, given {momentText(one.at)} by {one.paidBy}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </article>
      ))}
    </section>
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
    <ul className="mb-3 space-y-1 rounded-lg bg-ironman-navy-50 p-3 text-sm">
      {checks?.map((check) => (
        <li key={check.id} className="flex flex-wrap items-center justify-between gap-2">
          <span className={cn('text-gray-700', check.struck && 'line-through')}>
            {clockText(check.at)} <strong className="text-ironman-navy">{check.orderNumber.slice(-4)}</strong> {check.clothing}
            {check.amount !== null ? `, ${formatBdt(check.amount)}` : ''}
            {check.accepted ? '' : `: came back, “${check.reason}”${check.atFault ? ', not paid' : ', paid'}`}
          </span>
          {check.struck ? <span className="text-gray-700">Does not count: “{check.struck}”</span> : null}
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
