'use client'

import { useState, type FormEvent } from 'react'
import { Stepper } from '@/components/shop/stepper'
import { Dialog } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { pieces } from '@/lib/orders'
import { here } from '@/lib/pieces'
import { useAction } from '@/lib/use-action'
import type { ShopLine, ShopOrder } from '@/types'

/** The customer cancels. Finished ones are paid, so the shift lead counts them for every line. */
export function CountFinished({ order, onCounted, onClose }: { order: ShopOrder; onCounted: () => void; onClose: () => void }) {
  const lines = order.parts.flatMap((part) => part.lines).filter((line) => countable(line).length)
  const [counts, setCounts] = useState<Record<string, { finished: number; washed: number }>>(() =>
    Object.fromEntries(
      lines.map((line) => [
        line.itemId,
        { finished: countable(line).filter((piece) => piece.packed || piece.done === 'finished').length, washed: countable(line).filter((piece) => !piece.packed && piece.done === 'washed').length }
      ])
    )
  )
  const { busy, run } = useAction()
  const finished = Object.values(counts).reduce((sum, one) => sum + one.finished, 0)

  function put(line: ShopLine, what: 'finished' | 'washed', value: number) {
    const all = countable(line).length
    const now = counts[line.itemId]
    const other = what === 'finished' ? now.washed : now.finished
    // More of one is less of the other, and never more than there are
    const given = Math.min(value, all)
    setCounts({ ...counts, [line.itemId]: { ...now, [what]: given, [what === 'finished' ? 'washed' : 'finished']: Math.min(other, all - given) } })
  }

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch(`/shop/orders/${order.orderId}/finished`, { method: 'POST', body: { lines: Object.entries(counts).map(([itemId, one]) => ({ itemId, ...one })) } })
      onCounted()
    }, 'Saved. The customer sees the cost now')
  }

  return (
    <Dialog title={`${order.orderNumber.slice(-4)}: what is finished?`} save={busy ? 'Saving…' : `${pieces(finished)} finished`} busy={busy} onSubmit={save} onClose={onClose}>
      <p className="text-gray-700">The customer cancels and pays only for what is finished. Look at the pieces and count them.</p>
      <ul className="space-y-4">
        {lines.map((line) => (
          <li key={line.itemId} className="rounded-lg border border-ironman-navy-100 p-3 text-gray-700">
            <p>
              {countable(line).length} × <strong className="text-ironman-navy">{line.clothing}</strong>, {line.service}
            </p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="font-semibold">Finished</span>
              <Stepper label={`finished: ${line.clothing}, ${line.service}`} value={counts[line.itemId].finished} onChange={(value) => put(line, 'finished', value)} />
            </div>
            {line.canBeWashedOnly ? (
              <div className="mt-2 flex items-center justify-between gap-3">
                <span className="font-semibold">Washed, not ironed</span>
                <Stepper label={`washed: ${line.clothing}, ${line.service}`} value={counts[line.itemId].washed} onChange={(value) => put(line, 'washed', value)} />
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </Dialog>
  )
}

function countable(line: ShopLine) {
  return here(line).filter((piece) => piece.mark !== 'refused' && !piece.tooMuch)
}
