'use client'

import { Fragment, useCallback, useEffect, useState } from 'react'
import { PieceButtons } from '@/components/shop/piece-buttons'
import { OrderHeading, ShopLines } from '@/components/shop/shop-order'
import { MissingDialog, missesOf } from '@/components/shop/missing-dialog'
import { StillNotSent } from '@/components/shop/not-sent'
import { StopNote } from '@/components/shop/stop-note'
import { SinglePieces } from '@/components/shop/single-pieces'
import { TakeBack, useBoxPlace } from '@/components/shop/take-back'
import { bigMain, plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { Modal } from '@/components/ui/modal'
import { ShownOrder } from '@/components/ui/shown-order'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { pieces } from '@/lib/orders'
import { here, notSentIn, toDo } from '@/lib/pieces'
import { rest, useRest } from '@/lib/rest'
import { useAction } from '@/lib/use-action'
import { useUnsentList } from '@/lib/use-unsent'
import { useRefresh } from '@/lib/use-refresh'
import type { ShopOrder, ShopPart } from '@/types'

const toIron = (part: ShopPart) => part.lines.flatMap((line) => toDo(line, 'ironing')).length

/** The ironer's own list: how many, hanger or fold as a picture, the note, and one button for the whole order. */
export function MyIroning() {
  const [orders, setOrders] = useState<ShopOrder[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [looking, setLooking] = useState<string | null>(null)
  const [missing, setMissing] = useState<{ order: ShopOrder; part: ShopPart } | null>(null)

  /** Done, although a mark is chosen on this phone and not sent */
  const [unsent, setUnsent] = useState<{ order: ShopOrder; part: ShopPart } | null>(null)
  const notSent = useUnsentList().map((one) => one.pieceId)
  // An order of a message can be on the list above, with one single piece
  /** Null: not loaded yet. */
  const [singles, setSingles] = useState<number | null>(null)
  const { busy: isWorking, run } = useAction()
  const busy = useRest(isWorking)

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
  useRefresh(load, 20, !looking && !missing && !unsent)

  const parts = (orders ?? []).flatMap((order) => order.parts.filter((part) => part.step === 'ironing' && part.lines.flatMap(here).length > 0).map((part) => ({ order, part })))
  const place = useBoxPlace(parts.map(({ part }) => part.id))
  if (!orders) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={4} />
  const total = parts.filter(({ order }) => !order.stopped).reduce((sum, { part }) => sum + toIron(part), 0)
  const looked = parts.find(({ part }) => part.id === looking)

  function done(order: ShopOrder, part: ShopPart) {
    if (notSentIn(part, notSent).length && !unsent) return setUnsent({ order, part })
    setUnsent(null)
    const [partId, number] = [part.id, order.orderNumber]
    place.measure(partId)
    void run(async () => {
      try {
        await apiFetch(`/shop/parts/${partId}/ironed`, { method: 'POST' })
      } finally {
        await load()
        rest()
      }
    }, `${number} is done`).then((isSaved) => {
      if (isSaved) place.finished(partId)
    })
  }

  const justDone = <TakeBack key={`tap ${place.tap}`} list="/shop/my-work" what="ironed" orders={orders} tap={place.tap} room={place.room} onDone={() => void load()} />

  return (
    <section aria-label="My ironing">
      {singles !== null ? <ShownOrder list={orders} /> : null}
      <SinglePieces only="ironing" title="First these single pieces" onLoaded={setSingles} />
      {place.before === 'top' ? justDone : null}
      {/* Not under a single piece that has to be ironed */}
      {parts.length || !singles ? <p className="heading mb-3">{parts.length === 0 ? 'No orders to iron now.' : `${pieces(total)} to iron`}</p> : null}
      <ul className="space-y-5">
        {parts.map(({ order, part }) => {
          const ironed = toIron(part) ? `Done, all ${toIron(part)}` : 'Done'
          return (
          <Fragment key={part.id}>
          {place.before === part.id ? <li>{justDone}</li> : null}
          <li data-order={order.orderId} data-card={part.id} className="card p-5">
            <OrderHeading order={order} />
            <div className="mt-3">
              <ShopLines lines={part.lines} work="ironing" />
            </div>
            {order.specialInstructions ? <p className="note-warn mt-2">“{order.specialInstructions}”</p> : null}
            <StopNote order={order} />
            {order.stopped ? (
              <p className="mt-2 font-bold">What you have ironed is paid.</p>
            ) : (
              <button
                type="button"
                disabled={busy}
                aria-label={`${ironed}: ${order.orderNumber}`}
                onClick={() => done(order, part)}
                className={`${bigMain} mt-4`}
              >
                {ironed}
              </button>
            )}
            <button type="button" disabled={busy} className={`${plainButton} mt-3 min-h-12 w-full`} aria-label={`I found a stain or a hole: ${order.orderNumber}`} onClick={() => setLooking(part.id)}>
              I found a stain or a hole
            </button>
            <button type="button" disabled={busy} className={`${plainButton} mt-3 min-h-12 w-full`} aria-label={`A piece is missing: ${order.orderNumber}`} onClick={() => setMissing({ order, part })}>
              A piece is missing
            </button>
          </li>
          </Fragment>
          )
        })}
        {place.before === 'end' ? <li>{justDone}</li> : null}
      </ul>
      {unsent ? <StillNotSent pieces={notSentIn(unsent.part, notSent)} go="Done all the same" busy={busy} onLook={() => (setLooking(unsent.part.id), setUnsent(null))} onGo={() => done(unsent.order, unsent.part)} onClose={() => setUnsent(null)} /> : null}
      {missing ? <MissingDialog orderNumber={missing.order.orderNumber} pieces={missesOf(missing.part)} onDone={load} onClose={() => setMissing(null)} /> : null}
      {looked ? (
        <Modal title="Which piece is it?" onClose={() => setLooking(null)}>
          <PieceButtons order={looked.order} part={looked.part} onChanged={() => void load()} />
        </Modal>
      ) : null}
    </section>
  )
}
