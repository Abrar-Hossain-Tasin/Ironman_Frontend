'use client'

import { useCallback, useEffect, useState } from 'react'
import { PieceButtons } from '@/components/shop/piece-buttons'
import { OrderHeading, ShopLines } from '@/components/shop/shop-order'
import { StopNote } from '@/components/shop/stop-note'
import { SinglePieces } from '@/components/shop/single-pieces'
import { plainButton } from '@/components/ui/form'
import { Modal } from '@/components/ui/modal'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { pieces } from '@/lib/orders'
import { together } from '@/lib/pieces'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import type { ShopOrder } from '@/types'

/** The ironer's own list: how many, hanger or fold as a picture, the note, and one button for the whole order. */
export function MyIroning() {
  const [orders, setOrders] = useState<ShopOrder[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [looking, setLooking] = useState<string | null>(null)
  const { busy, run } = useAction()

  const load = useCallback(async () => {
    try {
      setOrders(await apiFetch<ShopOrder[]>('/shop/my-work'))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The list could not be loaded.')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 20, !looking)

  if (!orders) return error ? <p className="font-semibold text-ironman-red">{error}</p> : <TableSkeleton rows={4} />
  const parts = orders.flatMap((order) => order.parts.filter((part) => part.step === 'ironing').map((part) => ({ order, part })))
  const total = parts.filter(({ order }) => !order.stopped).reduce((sum, { part }) => sum + part.lines.flatMap(together).length, 0)
  const looked = parts.find(({ part }) => part.id === looking)

  function done(partId: string, number: string) {
    void run(async () => {
      try {
        await apiFetch(`/shop/parts/${partId}/ironed`, { method: 'POST' })
      } finally {
        await load()
      }
    }, `${number} is done`)
  }

  return (
    <section aria-label="My ironing">
      <SinglePieces only="ironing" title="First these single pieces" />
      <p className="mb-3 text-lg font-bold text-ironman-navy">{parts.length === 0 ? 'Nothing to iron now.' : `${pieces(total)} to iron`}</p>
      <ul className="space-y-4">
        {parts.map(({ order, part }) => (
          <li key={part.id} className="rounded-lg border border-ironman-navy-100 bg-white p-4 shadow-soft">
            <OrderHeading order={order} />
            <div className="mt-3">
              <ShopLines lines={part.lines} big />
            </div>
            {order.specialInstructions ? <p className="mt-2 rounded-lg bg-yellow-50 px-3 py-2 text-gray-700">“{order.specialInstructions}”</p> : null}
            <StopNote order={order} />
            {order.stopped ? (
              <p className="mt-2 font-semibold text-ironman-navy">What you have ironed is paid.</p>
            ) : (
              <button
                type="button"
                disabled={busy}
                aria-label={`Done: ${order.orderNumber}`}
                onClick={() => done(part.id, order.orderNumber)}
                className="focus-ring mt-4 min-h-16 w-full rounded-lg bg-ironman-red px-4 text-lg font-bold text-white disabled:opacity-60"
              >
                Done, all {part.lines.flatMap(together).length}
              </button>
            )}
            <button type="button" className={`${plainButton} mt-2 w-full`} aria-label={`Something is wrong: ${order.orderNumber}`} onClick={() => setLooking(part.id)}>
              I found a stain or a hole
            </button>
          </li>
        ))}
      </ul>
      {looked ? (
        <Modal title="Which piece is it?" onClose={() => setLooking(null)}>
          <PieceButtons order={looked.order} part={looked.part} onChanged={() => void load()} />
        </Modal>
      ) : null}
    </section>
  )
}
