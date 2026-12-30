'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { TrxField } from '@/components/money/trx-field'
import { mainButton, plainButton } from '@/components/ui/form'
import { apiFetch, endpoints } from '@/lib/api'
import { bkashKinds } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { formatBdt, localPhone } from '@/lib/utils'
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
        <p className="text-sm text-muted">{order.paymentMethod === 'bkash' ? 'You want to pay by bKash. You can do it now, or at the door when your clothes are returned.' : 'Pay the delivery man in cash or by bKash when your clothes are returned, or pay by bKash now.'}</p>
        <button type="button" className={`${plainButton} mt-3`} onClick={() => setOpen(true)}>
          Pay by bKash now
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={save} className="well mt-3 space-y-3 p-4">
      <p>
        {/* One whole sentence, or its parts stand in the wrong order in Bangla */}
        <strong>
          {!shopNumber
            ? `1. Send ${formatBdt(amount)} to our bKash number. It is not available here yet, so please ask us for it.`
            : numbers?.bkashKind
              ? `1. Choose “${bkashKinds[numbers.bkashKind]}” in bKash and send ${formatBdt(amount)} to ${localPhone(shopNumber)}.`
              : `1. Send ${formatBdt(amount)} by bKash to ${localPhone(shopNumber)}.`}
        </strong>
      </p>
      {order.count ? null : <p className="text-sm text-muted">The amount may change once your clothes are counted at your door.</p>}
      <TrxField label="2. Enter the transaction ID (TrxID) from the bKash message" value={transactionId} onChange={setTransactionId} />
      <div className="flex flex-wrap gap-3">
        <button type="submit" className={mainButton} disabled={busy}>
          {busy ? 'Saving…' : 'Confirm payment'}
        </button>
        <button type="button" className={plainButton} onClick={() => setOpen(false)}>
          Not now
        </button>
      </div>
    </form>
  )
}
