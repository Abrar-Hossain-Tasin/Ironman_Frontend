'use client'

import { useCallback, useEffect, useState } from 'react'
import { PieceButtons } from '@/components/shop/piece-buttons'
import { OrderHeading, ShopLines } from '@/components/shop/shop-order'
import { SinglePieces } from '@/components/shop/single-pieces'
import { StopNote } from '@/components/shop/stop-note'
import { NoPhoto } from '@/components/shop/no-photo'
import { TakeBack, useTakeBack } from '@/components/shop/take-back'
import { bigMain, bigPlain, plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { Modal } from '@/components/ui/modal'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { momentText } from '@/lib/days'
import { together, withoutPhoto } from '@/lib/pieces'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import type { ShopOrder, ShopPart } from '@/types'

/** What is in the machines, what comes next, and one big button for each order. Nothing has to be typed with wet hands. */
export function MyWashing() {
  const [orders, setOrders] = useState<ShopOrder[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [looking, setLooking] = useState<string | null>(null)
  const [asking, setAsking] = useState<{ order: ShopOrder; part: ShopPart } | null>(null)
  const { last, setLast } = useTakeBack()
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
  useRefresh(load, 20, !looking && !asking)

  if (!orders) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={4} />
  const parts = orders.flatMap((order) => order.parts.filter((part) => part.kind === 'laundry' && !part.washedAt).map((part) => ({ order, part })))
  const inMachine = parts.filter(({ part }) => part.step === 'cleaning')
  const waiting = parts.filter(({ part }) => part.step === 'sorted' && part.next === 'cleaning')
  const looked = parts.find(({ part }) => part.id === looking)

  function tap(order: ShopOrder, part: ShopPart, what: 'wash' | 'washed', done: string) {
    void run(async () => {
      try {
        await apiFetch(`/shop/parts/${part.id}/${what}`, { method: 'POST' })
        setAsking(null)
        setLast(what === 'washed' ? { partId: part.id, number: order.orderNumber, what: 'is washed' } : null)
      } finally {
        await load()
      }
    }, done)
  }

  function wash(order: ShopOrder, part: ShopPart) {
    if (withoutPhoto(part).length && !asking) setAsking({ order, part })
    else tap(order, part, 'wash', `${order.orderNumber} is in the machine`)
  }

  function list(title: string, rows: typeof parts, isInMachine: boolean) {
    if (rows.length === 0) return null
    return (
      <section aria-label={title} className="mb-6">
        <h2 className="heading mb-3">
          {title}, {rows.length}
        </h2>
        <ul className="space-y-5">
          {rows.map(({ order, part }) => (
            <li key={part.id} className="card p-5">
              <OrderHeading order={order} />
              {isInMachine ? <p className="mt-1 text-sm text-muted">Since {momentText(part.since)}</p> : null}
              <div className="mt-3">
                <ShopLines lines={part.lines} big />
              </div>
              {order.specialInstructions ? <p className="note-warn mt-2">“{order.specialInstructions}”</p> : null}
              <StopNote order={order} />
              {order.stopped ? null : (
                <button
                  type="button"
                  disabled={busy}
                  aria-label={`${isInMachine ? 'Washed' : 'Start washing'}: ${order.orderNumber}`}
                  onClick={() => (isInMachine ? tap(order, part, 'washed', `${order.orderNumber} is washed`) : wash(order, part))}
                  className={`${isInMachine ? bigMain : bigPlain} mt-4 min-h-20 text-xl`}
                >
                  {isInMachine ? `Washed, all ${part.lines.flatMap(together).length}` : 'Start washing'}
                </button>
              )}
              {isInMachine ? (
                <button type="button" className={`${plainButton} mt-3 min-h-12 w-full`} aria-label={`Something is wrong: ${order.orderNumber}`} onClick={() => setLooking(part.id)}>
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
      <TakeBack last={last} path="washed/undo" onDone={() => (setLast(null), void load())} />
      {parts.length === 0 ? <p className="card p-5 font-bold">Nothing to wash now.</p> : null}
      {list('In the machine', inMachine, true)}
      {list('To wash', waiting, false)}
      {asking ? <NoPhoto part={asking.part} busy={busy} go="Wash without photos" onGo={() => wash(asking.order, asking.part)} onClose={() => setAsking(null)} /> : null}
      {looked ? (
        <Modal title="Which piece is it?" onClose={() => setLooking(null)}>
          <PieceButtons order={looked.order} part={looked.part} onChanged={() => void load()} />
        </Modal>
      ) : null}
    </>
  )
}
