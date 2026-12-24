'use client'

import { useEffect, useState } from 'react'
import { Field, inputStyle, mainButton, plainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { pieces } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { formatBdt, localPhone } from '@/lib/utils'
import type { ExtraPiecesResponse, OrderResponse } from '@/types'

/** More was in the bag than at the door. Somebody calls the customer, and the work goes on after the answer. */
export function ExtraPieces({ order, onAnswered }: { order: OrderResponse; onAnswered: () => void }) {
  const [extras, setExtras] = useState<ExtraPiecesResponse | null>(null)
  const [name, setName] = useState(order.customer.fullName)
  const { busy, run } = useAction()
  const path = `/admin/orders/${order.id}/extra-pieces`

  useEffect(() => {
    apiFetch<ExtraPiecesResponse>(path).then(setExtras, () => {})
  }, [path, order.waitingPieces])

  if (!extras) return null
  const { total } = extras

  function answer(doThem: boolean) {
    void run(
      async () => {
        await apiFetch(path, { method: 'POST', body: { doThem, agreedName: name.trim(), total } })
        onAnswered()
      },
      doThem ? 'They are on the bill now' : 'They come back as they are'
    )
  }

  return (
    <section className="mt-3 rounded-lg border border-yellow-300 bg-yellow-50 p-4" aria-label="More than at the door">
      <h3 className="font-bold text-ironman-navy">{pieces(order.waitingPieces)} more than at the door</h3>
      <ul className="mt-1 text-sm text-gray-700">
        {extras.lines.map((line) => (
          <li key={`${line.clothing}-${line.service}`}>
            {line.quantity} × {line.clothing}, {line.service}, {formatBdt(line.unitPrice)} each
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-gray-700">
        Call{' '}
        <a href={`tel:${order.customer.phone}`} className="font-semibold text-ironman-red">
          {localPhone(order.customer.phone)}
        </a>
        . With {order.waitingPieces === 1 ? 'it' : 'them'} the total is <strong className="text-ironman-navy">{formatBdt(total)}</strong>, now it is {formatBdt(order.totalAmount)}. The work waits for the answer.
      </p>
      <div className="mt-3 max-w-xs">
        <Field label="Who gave the answer?">
          <input className={inputStyle} value={name} maxLength={120} onChange={(event) => setName(event.target.value)} />
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={mainButton} disabled={busy || !name.trim()} onClick={() => answer(true)}>
          Yes, {formatBdt(total)}
        </button>
        <button type="button" className={plainButton} disabled={busy || !name.trim()} onClick={() => answer(false)}>
          No, bring back as it is
        </button>
      </div>
    </section>
  )
}
