'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Dialog, Field, inputStyle, plainButton, ReasonField } from '@/components/ui/form'
import { AmountInput, amountProblem } from '@/components/ui/amount-input'
import { Sure } from '@/components/ui/sure'
import { apiFetch, endpoints } from '@/lib/api'
import { pieces } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { formatBdt, localPhone } from '@/lib/utils'
import type { CountChange, OrderResponse, PricingCell } from '@/types'

type Total = { pieces: number; total: number }

/** The customer wants other clothes or another service, or the count was wrong. Possible until the work begins, and always after a call. */
export function ChangeCount({ order, onChanged }: { order: OrderResponse; onChanged: () => void }) {
  const [now, setNow] = useState<CountChange | null>(null)
  const { busy, run } = useAction()
  const path = `/admin/orders/${order.id}/count`
  return (
    <>
      <button type="button" disabled={busy} className={`${plainButton} mt-3`} onClick={() => void run(async () => setNow(await apiFetch<CountChange>(path)))}>
        Change the clothes
      </button>
      {now ? <CountBox order={order} path={path} now={now} onChanged={onChanged} onClose={() => setNow(null)} /> : null}
    </>
  )
}

type CountBoxProps = { order: OrderResponse; path: string; now: CountChange; onChanged: () => void; onClose: () => void }

function CountBox({ order, path, now, onChanged, onClose }: CountBoxProps) {
  const [counts, setCounts] = useState<Record<string, string>>(() => Object.fromEntries(now.lines.map((line) => [line.itemId, String(line.now)])))
  const [more, setMore] = useState<{ cell: string; quantity: string }[]>([])
  const [pricing, setPricing] = useState<PricingCell[]>([])
  const [answer, setAnswer] = useState<{ asked: string; total: Total | null; problem: string | null } | null>(null)
  const [name, setName] = useState(order.customer.fullName)
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  useEffect(() => {
    if (now.canAdd) apiFetch<PricingCell[]>(endpoints.pricing).then(setPricing, () => {})
  }, [now.canAdd])

  const limits = (line: CountChange['lines'][number]) => ({ min: line.least, max: line.canGrow ? 500 : line.now, whole: true, pieces: true })
  const cells = more.flatMap((one) => pricing.filter((cell) => cell.id === one.cell).map((cell) => ({ clothingTypeId: cell.clothingTypeId, serviceCategoryId: cell.serviceCategoryId, quantity: Number(one.quantity) })))
  const isTyped = now.lines.every((line) => counts[line.itemId] && !amountProblem(counts[line.itemId], limits(line))) && more.every((one) => one.cell && Number(one.quantity) > 0)
  const isOther = now.lines.some((line) => Number(counts[line.itemId]) !== line.now) || more.length > 0
  const lines = now.lines.map((line) => ({ itemId: line.itemId, quantity: Number(counts[line.itemId]) }))
  const asked = isTyped && isOther ? JSON.stringify({ lines, more: cells }) : null

  // The customer hears the new total before saying yes
  useEffect(() => {
    if (!asked) return
    let old = false
    const timer = window.setTimeout(() => {
      apiFetch<Total>(`${path}/total`, { method: 'POST', body: JSON.parse(asked) as Record<string, unknown> }).then(
        (total) => !old && setAnswer({ asked, total, problem: null }),
        (err) => !old && setAnswer({ asked, total: null, problem: err instanceof Error ? err.message : 'The price could not be calculated.' })
      )
    }, 300)
    return () => {
      old = true
      window.clearTimeout(timer)
    }
  }, [asked, path])
  const next = answer?.asked === asked ? answer : null
  const before = now.lines.reduce((sum, line) => sum + line.now, 0)
  const isBig = next?.total && (next.total.pieces > 2 * before + 2 || 2 * next.total.pieces < before)

  function save(event: FormEvent) {
    event.preventDefault()
    if (!next?.total) return
    void run(async () => {
      await apiFetch(path, { method: 'POST', body: { lines, more: cells, agreedName: name.trim(), total: next.total!.total, reason: reason.trim() } })
      onClose()
      onChanged()
    }, 'The clothes are changed. The customer gets a message')
  }

  if (now.whyNot) {
    return (
      <Dialog title="Change the clothes" save="OK" no="Close" onSubmit={(event) => (event.preventDefault(), onClose())} onClose={onClose}>
        <p className="note-warn font-bold">{now.whyNot}</p>
      </Dialog>
    )
  }
  return (
    <Dialog title="Change the clothes" save={busy ? 'Saving…' : 'The customer agrees'} busy={busy || !next?.total} onSubmit={save} onClose={onClose}>
      <p>
        Only after a call with the customer:{' '}
        <a href={`tel:${order.customer.phone}`} className="link">
          {localPhone(order.customer.phone)}
        </a>
      </p>
      <p className="text-sm text-muted">For another service, set the old line to 0 and add the new one below.</p>
      {now.lines.map((line) => (
        <div key={line.itemId}>
          <Field label={`${line.clothing}, ${line.service}`} wrong={counts[line.itemId] ? amountProblem(counts[line.itemId], limits(line)) : 'Please enter a number.'}>
            <AmountInput {...limits(line)} className={`${inputStyle} text-xl font-bold`} value={counts[line.itemId]} onChange={(event) => setCounts({ ...counts, [line.itemId]: event.target.value })} />
          </Field>
          <p className="mt-1 text-sm text-muted">
            {`Until now ${line.now}, ${formatBdt(line.unitPrice)} each`}
            {line.notes ? <span className="block typed">“{line.notes}”</span> : null}
          </p>
        </div>
      ))}
      {more.map((one, index) => (
        <div key={index} className="grid grid-cols-[minmax(0,1fr)_6rem] items-end gap-3">
          <Field label="Clothes and service">
            <select className={inputStyle} required value={one.cell} onChange={(event) => setMore(more.map((other, at) => (at === index ? { ...other, cell: event.target.value } : other)))}>
              <option value="">Please choose</option>
              {pricing.map((cell) => (
                <option key={cell.id} value={cell.id}>
                  {cell.clothingTypeName}, {cell.serviceCategoryName}, {formatBdt(cell.price)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="How many?" wrong={amountProblem(one.quantity, { min: 1, max: 500, whole: true, pieces: true })}>
            <AmountInput min={1} max={500} whole pieces className={inputStyle} value={one.quantity} onChange={(event) => setMore(more.map((other, at) => (at === index ? { ...other, quantity: event.target.value } : other)))} />
          </Field>
        </div>
      ))}
      {now.canAdd ? (
        <button type="button" className={plainButton} onClick={() => setMore([...more, { cell: '', quantity: '1' }])}>
          Add other clothes or another service
        </button>
      ) : null}
      <div aria-live="polite">
        {next?.total ? (
          <p className="note-warn">
            <strong>{`Now ${pieces(next.total.pieces)}, together ${formatBdt(next.total.total)}.`}</strong> <span>{`Before it was ${formatBdt(order.totalAmount)}. Tell the customer the new total.`}</span>
          </p>
        ) : next?.problem ? (
          <p className="note-bad font-bold">{next.problem}</p>
        ) : null}
      </div>
      {isBig ? <Sure key={next!.total!.pieces}>{`Yes, ${pieces(next!.total!.pieces)} is right. Until now it was ${before}.`}</Sure> : null}
      <Field label="Who agreed in the call?">
        <input className={inputStyle} value={name} maxLength={120} required onChange={(event) => setName(event.target.value)} />
      </Field>
      <ReasonField label="Reason (kept in the history)" value={reason} onChange={setReason} often={['The customer called', 'Counted wrong at the door']} />
    </Dialog>
  )
}
