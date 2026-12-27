'use client'

import { useState, type FormEvent } from 'react'
import { Dialog, plainButton, ReasonField } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { inWork } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import type { OrderResponse } from '@/types'

/** The customer calls and does not want the rest of the work any more. */
export function StopWork({ order, onChanged }: { order: OrderResponse; onChanged: (order: OrderResponse) => void }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()
  if (order.stopped || !inWork.includes(order.status)) return null

  function stop(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onChanged(await apiFetch<OrderResponse>(`/admin/orders/${order.id}/stop`, { method: 'POST', body: { text: reason.trim() } }))
      setOpen(false)
    }, 'The shop has been informed')
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`${plainButton} border-alarm text-bad`}>
        Stop the work
      </button>
      {open ? (
        <Dialog title={`Stop ${order.orderNumber}?`} save={busy ? 'Stopping…' : 'Stop the work'} busy={busy || !reason.trim()} onSubmit={stop} onClose={() => setOpen(false)}>
          <p>
            <span>The shop stops work and checks how much is complete.</span> {order.deliveryCharge > 0 ? <span>The customer pays for the completed work and for pickup and return.</span> : <span>The customer pays only for the completed work.</span>}{' '}
            <span>The order is cancelled only after the customer approves the cost. Until then it stays on the list of problems.</span>
          </p>
          <ReasonField value={reason} onChange={setReason} often={['The customer called and cancels', 'Needs the clothes today']} label="Reason" />
        </Dialog>
      ) : null}
    </>
  )
}
