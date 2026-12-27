'use client'

import { useState, type FormEvent } from 'react'
import { Dialog, Field, inputStyle, plainButton, ReasonField } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import { formatBdt } from '@/lib/utils'
import type { OrderResponse } from '@/types'

type OrderCancelPanelProps = {
  order: OrderResponse
  /** The office writes down why. */
  forOffice?: boolean
  onCancelled: (order: OrderResponse) => void
}

/** Free, until the clothes are handed over. */
export function OrderCancelPanel({ order, forOffice = false, onCancelled }: OrderCancelPanelProps) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  if (!order.canCancel) return null
  const { notChecked } = order.money
  const sure = order.money.paid - notChecked

  function cancel(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onCancelled(await apiFetch<OrderResponse>(`/orders/${order.id}/cancel`, { method: 'PUT', body: { reason: reason.trim() || null } }))
      setOpen(false)
    }, 'The order has been cancelled')
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`${plainButton} border-ironman-red text-ironman-red-dark`}>
        Cancel order
      </button>
      {open ? (
        <Dialog title={`Cancel ${order.orderNumber}?`} save={busy ? 'Cancelling…' : 'Yes, cancel it'} no="No, keep the order" busy={busy} onSubmit={cancel} onClose={() => setOpen(false)}>
          <p className="text-sm text-muted">Cancelling is free because we have not collected the clothes yet. A cancelled order cannot be reopened, but you can book again at any time.</p>
          {sure > 0 ? <p className="note-good font-bold">{formatBdt(sure)} were paid for this order already. They are given back within 5 working days.</p> : null}
          {notChecked > 0 ? <p className="note-warn font-bold">A bKash payment of {formatBdt(notChecked)} is still being checked. If we find it, it is given back within 5 working days.</p> : null}
          {forOffice ? (
            <ReasonField value={reason} onChange={setReason} often={['The customer called', 'Twice nobody home', 'Booked by mistake']} label="Reason (visible to the customer)" />
          ) : (
            <Field label="Reason (optional)">
              <input className={inputStyle} maxLength={300} value={reason} onChange={(event) => setReason(event.target.value)} />
            </Field>
          )}
        </Dialog>
      ) : null}
    </>
  )
}
