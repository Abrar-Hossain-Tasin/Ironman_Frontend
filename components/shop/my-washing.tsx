'use client'

import { useCallback, useEffect, useState } from 'react'
import { PieceButtons } from '@/components/shop/piece-buttons'
import { OrderHeading, ShopLines } from '@/components/shop/shop-order'
import { SinglePieces } from '@/components/shop/single-pieces'
import { StopNote } from '@/components/shop/stop-note'
import { plainButton } from '@/components/ui/form'
import { Modal } from '@/components/ui/modal'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { momentText } from '@/lib/days'
import { together } from '@/lib/pieces'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import type { ShopOrder, ShopPart } from '@/types'

/** What is in the machines, what comes next, and one big button for each order. Nothing has to be typed with wet hands. */
export function MyWashing() {
  const [orders, setOrders] = useState<ShopOrder[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [looking, setLooking] = useState<string | null>(null)
  const { busy, run } = useAction()

  const load = useCallback(async () => {
    try {
      setOrders(await apiFetch<ShopOrder[]>('/shop/washing'))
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
  const parts = orders.flatMap((order) => order.parts.filter((part) => part.kind === 'laundry' && !part.washedAt).map((part) => ({ order, part })))
  const inMachine = parts.filter(({ part }) => part.step === 'cleaning')
  const waiting = parts.filter(({ part }) => part.step === 'sorted' && part.next === 'cleaning')
  const looked = parts.find(({ part }) => part.id === looking)

  function tap(part: ShopPart, what: 'wash' | 'washed', done: string) {
    void run(async () => {
      try {
        await apiFetch(`/shop/parts/${part.id}/${what}`, { method: 'POST' })
      } finally {
        await load()
      }
    }, done)
  }

  function list(title: string, rows: typeof parts, isInMachine: boolean) {
    if (rows.length === 0) return null
    return (
      <section aria-label={title} className="mb-6">
        <h2 className="mb-3 text-lg font-bold text-ironman-navy">
          {title}, {rows.length}
        </h2>
        <ul className="space-y-4">
          {rows.map(({ order, part }) => (
            <li key={part.id} className="rounded-lg border border-ironman-navy-100 bg-white p-4 shadow-soft">
              <OrderHeading order={order} />
              {isInMachine ? <p className="mt-1 text-sm text-gray-600">Since {momentText(part.since)}</p> : null}
              <div className="mt-3">
                <ShopLines lines={part.lines} big />
              </div>
              {order.specialInstructions ? <p className="mt-2 rounded-lg bg-yellow-50 px-3 py-2 text-gray-700">“{order.specialInstructions}”</p> : null}
              <StopNote order={order} />
              {order.stopped ? null : (
                <button
                  type="button"
                  disabled={busy}
                  aria-label={`${isInMachine ? 'Washed' : 'Start washing'}: ${order.orderNumber}`}
                  onClick={() => (isInMachine ? tap(part, 'washed', `${order.orderNumber} is washed`) : tap(part, 'wash', `${order.orderNumber} is in the machine`))}
                  className={`focus-ring mt-4 min-h-20 w-full rounded-lg px-4 text-xl font-bold text-white disabled:opacity-60 ${isInMachine ? 'bg-ironman-red' : 'bg-ironman-navy'}`}
                >
                  {isInMachine ? `Washed, all ${part.lines.flatMap(together).length}` : 'Start washing'}
                </button>
              )}
              {isInMachine ? (
                <button type="button" className={`${plainButton} mt-2 w-full`} aria-label={`Something is wrong: ${order.orderNumber}`} onClick={() => setLooking(part.id)}>
                  I found a stain or a hole
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    )
  }

  return (
    <>
      <SinglePieces only="cleaning" title="First these single pieces" />
      {parts.length === 0 ? <p className="mb-3 text-lg font-bold text-ironman-navy">Nothing to wash now.</p> : null}
      {list('In the machine', inMachine, true)}
      {list('To wash', waiting, false)}
      {looked ? (
        <Modal title="Which piece is it?" onClose={() => setLooking(null)}>
          <PieceButtons order={looked.order} part={looked.part} onChanged={() => void load()} />
        </Modal>
      ) : null}
    </>
  )
}
