'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Dialog, Field, inputStyle, plainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import { formatBdt, localPhone } from '@/lib/utils'
import type { ExtraPiecesResponse, OrderResponse } from '@/types'

/** The bag had fewer pieces than the count at the door. If the customer says the same, the count is put right. */
export function NeverCame({ order, onChanged }: { order: OrderResponse; onChanged: () => void }) {
  const [gone, setGone] = useState<ExtraPiecesResponse | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [name, setName] = useState(order.customer.fullName)
  const { busy, run } = useAction()
  const path = `/admin/orders/${order.id}/never-came`

  useEffect(() => {
    apiFetch<ExtraPiecesResponse>(path).then(setGone, () => {})
  }, [path, order.missingPieces.length])

  if (!gone?.lines.length) return null
  const { total } = gone

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch(path, { method: 'POST', body: { agreedName: name.trim(), total } })
      setIsOpen(false)
      onChanged()
    }, 'The count is corrected. The customer gets a message')
  }

  return (
    <>
      <button type="button" className={`${plainButton} mt-3`} onClick={() => setIsOpen(true)}>
        The count at the door was wrong
      </button>
      {isOpen ? (
        <Dialog title="Correct the count" save={busy ? 'Saving…' : 'The customer agrees'} busy={busy || !name.trim()} onSubmit={save} onClose={() => setIsOpen(false)}>
          <p>
            Only after a call with the customer:{' '}
            <a href={`tel:${order.customer.phone}`} className="link">
              {localPhone(order.customer.phone)}
            </a>
            . These were counted at the door, but were not in the bag:
          </p>
          <ul>
            {gone.lines.map((line) => (
              <li key={`${line.clothing}-${line.service}`} className="font-bold">
                {line.quantity} × {line.clothing}, {line.service}
              </li>
            ))}
          </ul>
          <p>
            Without them the total is <strong>{formatBdt(total)}</strong>, now it is {formatBdt(order.totalAmount)}. Nobody looks for them any more, and the customer cannot report them as lost.
          </p>
          <Field label="Who agreed in the call?">
            <input className={inputStyle} value={name} maxLength={120} required onChange={(event) => setName(event.target.value)} />
          </Field>
        </Dialog>
      ) : null}
    </>
  )
}
