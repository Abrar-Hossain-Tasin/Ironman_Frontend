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
    }, 'Thank you. We look up the number and tell you.')
  }

  if (!open) {
    return (
      <div className="mt-3 text-sm text-gray-700">
        <p>Pay the delivery man in cash or with bKash when the clothes are back, or pay with bKash now.</p>
        <button type="button" className={`${plainButton} mt-2`} onClick={() => setOpen(true)}>
          I pay with bKash now
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={save} className="mt-3 space-y-3 rounded-lg bg-ironman-navy-50 p-4">
      <p className="text-gray-700">
        1. Send <strong className="text-ironman-navy">{formatBdt(amount)}</strong> with bKash{numbers?.bkashKind ? <>, choose “{bkashKinds[numbers.bkashKind]}”</> : null}
        {shopNumber ? (
          <>
            {' '}
            to <strong className="text-ironman-navy">{localPhone(shopNumber)}</strong>
          </>
        ) : (
          ' to the number of the shop. It is not here yet, please ask us'
        )}
        .
      </p>
      {order.count ? null : <p className="text-sm text-gray-700">The amount can change when we count the clothes at your door.</p>}
      <Field label="2. The transaction number from the message of bKash">
        <input
          className={`${inputStyle} bg-white font-bold uppercase`}
          autoComplete="off"
          maxLength={20}
          value={transactionId}
          onChange={(event) => setTransactionId(latinDigits(event.target.value).replace(/\s/g, '').toUpperCase())}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={mainButton} disabled={busy || !bkashNumber.test(transactionId)}>
          {busy ? 'Saving…' : 'I have paid'}
        </button>
        <button type="button" className={plainButton} onClick={() => setOpen(false)}>
          Not now
        </button>
      </div>
    </form>
  )
}
