'use client'

import { Fragment, useCallback, useEffect, useState } from 'react'
import { PieceButtons } from '@/components/shop/piece-buttons'
import { OrderHeading, ShopLines } from '@/components/shop/shop-order'
import { SinglePieces } from '@/components/shop/single-pieces'
import { MissingDialog, missesOf } from '@/components/shop/missing-dialog'
import { StopNote } from '@/components/shop/stop-note'
import { StillNotSent } from '@/components/shop/not-sent'
import { NoPhoto } from '@/components/shop/no-photo'
import { TakeBack, useBoxPlace } from '@/components/shop/take-back'
import { bigMain, plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { Modal } from '@/components/ui/modal'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { momentText } from '@/lib/days'
import { here, notSentIn, toDo, withoutPhoto } from '@/lib/pieces'
import { rest, useRest } from '@/lib/rest'
import { useAction } from '@/lib/use-action'
import { useUnsentList } from '@/lib/use-unsent'
import { useRefresh } from '@/lib/use-refresh'
import type { ShopOrder, ShopPart } from '@/types'

/** The card of an order. It is another one in the machine than before it, because it stands in another list. */
const cardOf = (part: ShopPart) => `${part.step} ${part.id}`

/** What is in the machines, what comes next, and one big button for each order. Nothing has to be typed with wet hands. */
export function MyWashing() {
  const [orders, setOrders] = useState<ShopOrder[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [looking, setLooking] = useState<string | null>(null)
  /** Null: not loaded yet. */
  const [singles, setSingles] = useState<number | null>(null)
  const [missing, setMissing] = useState<{ order: ShopOrder; part: ShopPart } | null>(null)
  const [asking, setAsking] = useState<{ order: ShopOrder; part: ShopPart } | null>(null)

  /** Washed, although a mark is chosen on this phone and not sent */
  const [unsent, setUnsent] = useState<{ order: ShopOrder; part: ShopPart } | null>(null)
  const notSent = useUnsentList().map((one) => one.pieceId)
  const { busy: isWorking, run } = useAction()
  const busy = useRest(isWorking)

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
  useRefresh(load, 20, !looking && !asking && !missing && !unsent)

  const parts = (orders ?? []).flatMap((order) => order.parts.filter((part) => part.kind === 'laundry' && !part.washedAt && part.lines.flatMap(here).length > 0).map((part) => ({ order, part })))
  const inMachine = parts.filter(({ part }) => part.step === 'cleaning')
  const waiting = parts.filter(({ part }) => part.step === 'sorted' && part.next === 'cleaning')
  const place = useBoxPlace([...inMachine, ...waiting].map(({ part }) => cardOf(part)))
  if (!orders) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={4} />
  const looked = parts.find(({ part }) => part.id === looking)
  const justDone = <TakeBack key={`tap ${place.tap}`} list="/shop/washing" what="washed" orders={orders} tap={place.tap} room={place.room} onDone={() => void load()} />

  function tap(order: ShopOrder, part: ShopPart, what: 'wash' | 'washed', done: string) {
    place.measure(cardOf(part))
    void run(async () => {
      try {
        await apiFetch(`/shop/parts/${part.id}/${what}`, { method: 'POST' })
        setAsking(null)
      } finally {
        await load()
        rest()
      }
    }, done).then((isSaved) => {
      if (isSaved) place.finished(cardOf(part))
    })
  }

  function finish(order: ShopOrder, part: ShopPart) {
    if (notSentIn(part, notSent).length && !unsent) return setUnsent({ order, part })
    setUnsent(null)
    tap(order, part, 'washed', `${order.orderNumber} is washed`)
  }

  function wash(order: ShopOrder, part: ShopPart) {
    if (withoutPhoto(part).length && !asking) setAsking({ order, part })
    else tap(order, part, 'wash', `${order.orderNumber} is in the machine`)
  }

  /** The box stands above the title if it comes before the first card, because what was finished is not "To wash" */
  const boxBefore = (rows: typeof parts) => rows.length > 0 && place.before === cardOf(rows[0].part)

  function list(title: string, rows: typeof parts, isInMachine: boolean) {
    if (rows.length === 0) return null
    return (
      <Fragment key={title}>
      {boxBefore(rows) ? <div className="mb-6">{justDone}</div> : null}
      <section aria-label={title} className="mb-6">
        <h2 className="heading mb-3">
          {title}, {rows.length}
        </h2>
        <ul className="space-y-5">
          {rows.map(({ order, part }, index) => {
            const count = part.lines.flatMap((line) => toDo(line, 'cleaning')).length
            const washed = count ? `Washed, all ${count}` : 'Washed'
            return (
            <Fragment key={part.id}>
            {index > 0 && place.before === cardOf(part) ? <li>{justDone}</li> : null}
            <li data-card={cardOf(part)} className="card p-5">
              <OrderHeading order={order} />
              {isInMachine ? <p className="mt-1 text-sm text-muted">Since {momentText(part.since)}</p> : null}
              <div className="mt-3">
                <ShopLines lines={part.lines} work="cleaning" />
              </div>
              {order.specialInstructions ? <p className="note-warn mt-2">“{order.specialInstructions}”</p> : null}
              <StopNote order={order} />
              {order.stopped ? null : (
                <button
                  type="button"
                  disabled={busy}
                  aria-label={`${isInMachine ? washed : 'Start washing'}: ${order.orderNumber}`}
                  onClick={() => (isInMachine ? finish(order, part) : wash(order, part))}
                  className={`${bigMain} mt-4 min-h-20 text-xl`}
                >
                  {isInMachine ? washed : 'Start washing'}
                </button>
              )}
              {isInMachine ? (
                <button type="button" disabled={busy} className={`${plainButton} mt-3 min-h-12 w-full`} aria-label={`I found a stain or a hole: ${order.orderNumber}`} onClick={() => setLooking(part.id)}>
                  I found a stain or a hole
                </button>
              ) : null}
              <button type="button" disabled={busy} className={`${plainButton} mt-3 min-h-12 w-full`} aria-label={`A piece is missing: ${order.orderNumber}`} onClick={() => setMissing({ order, part })}>
                A piece is missing
              </button>
            </li>
            </Fragment>
            )
          })}
        </ul>
      </section>
      </Fragment>
    )
  }

  return (
    <>
      <SinglePieces only="cleaning" title="First these single pieces" onLoaded={setSingles} />
      {place.before === 'top' ? justDone : null}
      {/* Not under a single piece that has to be washed */}
      {parts.length === 0 && !singles ? <p className="card p-5 font-bold">Nothing to wash now.</p> : null}
      {list('In the machine', inMachine, true)}
      {list('To wash', waiting, false)}
      {place.before === 'end' ? justDone : null}
      {asking ? <NoPhoto part={asking.part} busy={busy} go="Wash without photos" onGo={() => wash(asking.order, asking.part)} onClose={() => setAsking(null)} /> : null}
      {unsent ? <StillNotSent pieces={notSentIn(unsent.part, notSent)} go="Washed all the same" busy={busy} onLook={() => (setLooking(unsent.part.id), setUnsent(null))} onGo={() => finish(unsent.order, unsent.part)} onClose={() => setUnsent(null)} /> : null}
      {missing ? <MissingDialog orderNumber={missing.order.orderNumber} pieces={missesOf(missing.part)} onDone={load} onClose={() => setMissing(null)} /> : null}
      {looked ? (
        <Modal title="Which piece is it?" onClose={() => setLooking(null)}>
          <PieceButtons order={looked.order} part={looked.part} onChanged={() => void load()} />
        </Modal>
      ) : null}
    </>
  )
}
