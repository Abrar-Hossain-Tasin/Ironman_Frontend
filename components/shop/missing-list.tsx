'use client'

import { useCallback, useEffect, useState } from 'react'
import { plainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import type { ShopOrder, SinglePiece } from '@/types'

/** What nobody finds. It can turn up weeks later, long after the parcel has left. */
export function MissingList({ orders, onChanged }: { orders: ShopOrder[]; onChanged: () => void }) {
  const [missing, setMissing] = useState<SinglePiece[]>([])
  const { busy, run } = useAction()

  const load = useCallback(async () => {
    setMissing(await apiFetch<SinglePiece[]>('/shop/missing-pieces').catch(() => []))
  }, [])
  // As often as the list above it
  useEffect(() => {
    void load()
  }, [load, orders])

  if (!missing.length) return null
  return (
    <section className="card border-2 border-ironman-red p-5" aria-label="Missing pieces">
      <h3 className="text-lg font-bold text-ironman-red-dark">Please look for these: {missing.length}</h3>
      <ul className="lines mt-2">
        {missing.map(({ piece, order, clothing, service }) => (
          <li key={piece.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <p>
              <strong>{clothing}</strong>, {service}, of {order.orderNumber}
              {piece.tag ? `, tag ${piece.tag}` : ''}
              {piece.mark === 'lost' ? <span className="block text-sm font-bold text-ironman-red-dark">Longer than 48 hours. It counts as lost</span> : null}
            </p>
            <button
              type="button"
              className={plainButton}
              disabled={busy}
              aria-label={`Found: ${clothing}, ${order.orderNumber}`}
              onClick={() =>
                void run(async () => {
                  await apiFetch(`/shop/pieces/${piece.id}/found`, { method: 'POST' })
                  await load()
                  onChanged()
                }, 'Found. The office and the customer know it now')
              }
            >
              I have found it
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
