'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Field, inputStyle, mainButton, plainButton } from '@/components/ui/form'
import { apiFetch, endpoints } from '@/lib/api'
import { bkashKinds, bkashNumber } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { formatBdt, latinDigits, localPhone } from '@/lib/utils'
import type { OrderResponse, ShopNumbersResponse } from '@/types'

/** The customer has sent the money already and types the number from the message. The backend knows how much it has to be. */
export function BkashForm({ order, onPaid }: { order: OrderResponse; onPaid: (order: OrderResponse) => void }) {
  const [open, setOpen] = useState(false)
  const [numbers, setNumbers] = useState<ShopNumbersResponse | null>(null)
  const shopNumber = numbers?.bkashNumber
  const [transactionId, setTransactionId] = useState('')
  const { busy, run } = useAction()
  const amount = order.money.dueNow

  useEffect(() => {
    if (open) apiFetch<ShopNumbersResponse>(endpoints.shopNumbers).then(setNumbers, () => {})
  }, [open])

  if (amount <= 0 || order.status === 'cancelled') return null

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onPaid(await apiFetch<OrderResponse>(`/orders/${order.id}/payments/bkash`, { method: 'POST', body: { transactionId } }))
      setTransactionId('')
      setOpen(false)
    }, 'Thank you. We will verify the transaction and notify you.')
  }

  if (!open) {
    return (
      <div className="mt-3">
        <p className="text-sm text-muted">Pay the delivery man in cash or by bKash when your clothes are returned, or pay by bKash now.</p>
        <button type="button" className={`${plainButton} mt-3`} onClick={() => setOpen(true)}>
          Pay by bKash now
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={save} className="well mt-3 space-y-3 p-4">
      <p>
        1. Send <strong>{formatBdt(amount)}</strong> by bKash{numbers?.bkashKind ? <>, choose “{bkashKinds[numbers.bkashKind]}”</> : null}
        {shopNumber ? (
          <>
            {' '}
            to <strong>{localPhone(shopNumber)}</strong>
          </>
        ) : (
          ' to our bKash number. It is not available here yet, so please ask us for it'
        )}
        .
      </p>
      {order.count ? null : <p className="text-sm text-muted">The amount may change once your clothes are counted at your door.</p>}
      <Field label="2. Enter the transaction ID (TrxID) from the bKash message">
        <input
          className={`${inputStyle} font-bold uppercase`}
          autoComplete="off"
          maxLength={20}
          value={transactionId}
          onChange={(event) => setTransactionId(latinDigits(event.target.value).replace(/\s/g, '').toUpperCase())}
        />
      </Field>
      <div className="flex flex-wrap gap-3">
        <button type="submit" className={mainButton} disabled={busy || !bkashNumber.test(transactionId)}>
          {busy ? 'Saving…' : 'Confirm payment'}
        </button>
        <button type="button" className={plainButton} onClick={() => setOpen(false)}>
          Not now
        </button>
      </div>
    </form>
  )
}
