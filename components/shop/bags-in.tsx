'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { mainButton } from '@/components/ui/form'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { clockText, dayText } from '@/lib/days'
import { pieces } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import type { BagResponse } from '@/types'

/** The shift lead takes the bags from a delivery man, one after the other and without opening them. */
export function BagsIn() {
  const [bags, setBags] = useState<BagResponse[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { busy, run } = useAction()

  const load = useCallback(async () => {
    try {
      setBags(await apiFetch<BagResponse[]>('/shop/bags'))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The bags could not be loaded.')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 20)

  const byMan = useMemo(() => {
    const groups = new Map<string, BagResponse[]>()
    bags?.forEach((bag) => groups.set(bag.deliveryMan, [...(groups.get(bag.deliveryMan) ?? []), bag]))
    return [...groups]
  }, [bags])

  function receive(bag: BagResponse) {
    void run(async () => {
      try {
        await apiFetch(`/shop/bags/${encodeURIComponent(bag.bagNumber)}/receive`, { method: 'POST' })
      } finally {
        await load()
      }
    }, `Bag ${bag.bagNumber} is in the shop. ${bag.deliveryMan} knows it.`)
  }

  return (
    <section className="rounded-lg bg-white p-4 shadow-soft" aria-label="Bags in">
      <h2 className="text-lg font-bold text-ironman-navy">Bags in</h2>
      <p className="text-sm text-gray-600">Tap “Received” for every bag, in front of the delivery man. The pieces are counted later.</p>
      {error ? <p className="mt-3 font-semibold text-ironman-red">{error}</p> : null}
      {!bags && !error ? <TableSkeleton rows={3} /> : null}
      {bags?.length === 0 ? <p className="mt-3 font-semibold text-ironman-navy">No bag is on its way.</p> : null}
      {byMan.map(([man, his]) => (
        <div key={man} className="mt-4">
          <h3 className="font-semibold text-ironman-navy">
            {man}, {his.length === 1 ? '1 order' : `${his.length} orders`}
          </h3>
          <ul className="mt-1 divide-y divide-ironman-navy-100">
            {his.map((bag) => (
              <li key={bag.orderId} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-2xl font-bold text-ironman-navy">
                    {bag.bagNumber}
                    {bag.bagCount > 1 ? <span className="text-base"> × {bag.bagCount} bags</span> : null}
                  </p>
                  <p className="text-sm text-gray-700">
                    {bag.orderNumber}, {pieces(bag.pieces)}, collected {clockText(bag.collectedAt)}, back on {dayText(bag.promisedDay)}
                  </p>
                </div>
                <button type="button" disabled={busy} className={`${mainButton} shrink-0`} aria-label={`Received: bag ${bag.bagNumber}`} onClick={() => receive(bag)}>
                  Received
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}
