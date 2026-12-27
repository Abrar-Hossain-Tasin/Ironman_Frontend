'use client'

import { useCallback, useEffect, useState } from 'react'
import { PieceButtons } from '@/components/shop/piece-buttons'
import { OrderHeading, ShopLines } from '@/components/shop/shop-order'
import { StopNote } from '@/components/shop/stop-note'
import { SinglePieces } from '@/components/shop/single-pieces'
import { TakeBack, useTakeBack } from '@/components/shop/take-back'
import { bigMain, plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { Modal } from '@/components/ui/modal'
import { ShownOrder } from '@/components/ui/shown-order'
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
  const { last, setLast } = useTakeBack()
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

  if (!orders) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={4} />
  const parts = orders.flatMap((order) => order.parts.filter((part) => part.step === 'ironing').map((part) => ({ order, part })))
  const total = parts.filter(({ order }) => !order.stopped).reduce((sum, { part }) => sum + part.lines.flatMap(together).length, 0)
  const looked = parts.find(({ part }) => part.id === looking)

  function done(partId: string, number: string) {
    void run(async () => {
      try {
        await apiFetch(`/shop/parts/${partId}/ironed`, { method: 'POST' })
        setLast({ partId, number, what: 'is done' })
      } finally {
        await load()
      }
    }, `${number} is done`)
  }

  return (
    <section aria-label="My ironing">
      <ShownOrder list={orders} />
      <SinglePieces only="ironing" title="First these single pieces" />
      <TakeBack last={last} path="ironed/undo" onDone={() => (setLast(null), void load())} />
      <p className="heading mb-3">{parts.length === 0 ? 'Nothing to iron now.' : `${pieces(total)} to iron`}</p>
      <ul className="space-y-5">
        {parts.map(({ order, part }) => (
          <li key={part.id} data-order={order.orderId} className="card p-5">
            <OrderHeading order={order} />
            <div className="mt-3">
              <ShopLines lines={part.lines} big />
            </div>
            {order.specialInstructions ? <p className="note-warn mt-2">“{order.specialInstructions}”</p> : null}
            <StopNote order={order} />
            {order.stopped ? (
              <p className="mt-2 font-bold">What you have ironed is paid.</p>
            ) : (
              <button
                type="button"
                disabled={busy}
                aria-label={`Done: ${order.orderNumber}`}
                onClick={() => done(part.id, order.orderNumber)}
                className={`${bigMain} mt-4`}
              >
                Done, all {part.lines.flatMap(together).length}
              </button>
            )}
            <button type="button" className={`${plainButton} mt-3 min-h-12 w-full`} aria-label={`Something is wrong: ${order.orderNumber}`} onClick={() => setLooking(part.id)}>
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
