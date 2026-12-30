'use client'

import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { FinishPicture } from '@/components/orders/finish-picture'
import { FoundPiece } from '@/components/shop/found-piece'
import { PieceButtons, PieceWords } from '@/components/shop/piece-buttons'
import { SendBack } from '@/components/shop/send-back'
import { OrderHeading } from '@/components/shop/shop-order'
import { MissingDialog, missOf } from '@/components/shop/missing-dialog'
import { MissingList } from '@/components/shop/missing-list'
import { StopNote } from '@/components/shop/stop-note'
import { SinglePieces } from '@/components/shop/single-pieces'
import { TakeBack, useBoxPlace } from '@/components/shop/take-back'
import { WrongTaps } from '@/components/shop/wrong-taps'
import { mainButton, plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { Modal } from '@/components/ui/modal'
import { TableSkeleton } from '@/components/ui/skeleton'
import { PartBadge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { useSaved } from '@/lib/door'
import { toast } from '@/lib/toast'
import { partNames, pieces } from '@/lib/orders'
import { asideText, here, inTheirPlace, isAside, pieceName, together } from '@/lib/pieces'
import { rest, useRest } from '@/lib/rest'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { cn } from '@/lib/utils'
import type { ShopLine, ShopOrder, ShopPart, ShopPiece } from '@/types'

/** After it was sent back and done again it has to be tapped once more, so an old tap does not count. */
const tapOf = (piece: ShopPiece) => (piece.sentBack ? `${piece.id} ${piece.sentBack.at}` : piece.id)

/** Every piece is tapped when it lies on the table. "Ready" can only be chosen when all of them are there. */
export function FinalCheck() {
  const [orders, setOrders] = useState<ShopOrder[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const shown = useRef<ShopOrder[]>([])

  /** @param isOwn after an own step. Otherwise somebody else took the order away, and the packer has to hear it */
  const load = useCallback(async (isOwn = false) => {
    try {
      const next = inTheirPlace(shown.current, await apiFetch<ShopOrder[]>('/shop/checks'))
      const gone = shown.current.filter((order) => !next.some((one) => one.orderId === order.orderId))
      if (!isOwn && gone.length) toast.warning(gone.length === 1 ? `${gone[0].orderNumber} is not at the final check any more. Somebody else has moved it.` : `${gone.length} orders are not at the final check any more. Somebody else has moved them.`)
      shown.current = next
      setOrders(next)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The list could not be loaded.')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 20)
  const place = useBoxPlace(orders?.map((order) => order.orderId) ?? [])

  if (!orders) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={4} />

  const justDone = <TakeBack key={`tap ${place.tap}`} list="/shop/checks" what="ready" orders={orders} tap={place.tap} room={place.room} onDone={() => void load(true)} />

  return (
    <section aria-label="Final check" className="space-y-5">
      <WrongTaps kind="sentBack" fresh={orders} onDone={() => load(true)} />
      {place.before === 'top' ? justDone : null}
      {orders.length === 0 ? <p className="card p-5 font-bold">Nothing is waiting for the final check.</p> : null}
      {orders.map((order) => (
        <Fragment key={order.orderId}>
        {place.before === order.orderId ? justDone : null}
        <article data-card={order.orderId} className="card p-5" aria-label={order.orderNumber}>
          <OrderHeading order={order} />
          <StopNote order={order} />
          {order.specialInstructions ? <p className="note-warn mt-2 text-sm">“{order.specialInstructions}”</p> : null}
          {order.parts.map((part) =>
            part.step === 'final_check' ? (
              <PartCheck key={part.id} order={order} part={part} isOnly={order.parts.length === 1} onChanged={() => load(true)} beforeReady={() => place.measure(order.orderId)} onReady={() => place.finished(order.orderId)} />
            ) : (
              <div key={part.id} className="well mt-4 flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <p>
                  <strong>{partNames[part.kind]}</strong>, {pieces(part.lines.flatMap(here).length)}
                </p>
                <PartBadge step={part.step} />
              </div>
            )
          )}
        </article>
        </Fragment>
      ))}
      {place.before === 'end' ? justDone : null}
      {/* Most of them only wait here, so the orders with something to do come first */}
      <SinglePieces only="final_check" title="Single pieces at the final check" onChanged={() => void load(true)} />
      <MissingList orders={orders} onChanged={() => void load(true)} />
    </section>
  )
}

type PartCheckProps = { order: ShopOrder; part: ShopPart; isOnly: boolean; onChanged: () => Promise<void>; beforeReady: () => void; onReady: () => void }

function PartCheck({ order, part, isOnly, onChanged, beforeReady, onReady }: PartCheckProps) {
  const all = part.lines.flatMap(together)
  // They come back alone, and the parcel waits for them, unless the customer takes the others first
  const away = part.lines.flatMap(here).filter((piece) => isAside(piece) && !piece.later).length
  // Only what this person has tapped. The rest comes from the backend, so two people can check at once.
  // It stays on this phone when another page is opened, until it is saved
  const [tapped, setTapped] = useSaved<Record<string, boolean>>(`ironman-check-${part.id}`, {})
  const [asking, setAsking] = useState<ShopLine | null>(null)
  const [found, setFound] = useState<{ piece: ShopPiece; name: string } | null>(null)
  const [isBad, setIsBad] = useState(false)
  const [isLooking, setIsLooking] = useState(false)
  const { busy: isWorking, run } = useAction()
  const busy = useRest(isWorking)
  const isThere = (piece: ShopPiece) => tapped[tapOf(piece)] ?? piece.arrived
  const arrived = all.filter(isThere).map((piece) => piece.id)
  const isHeld = order.stopped === 'count' || order.stopped === 'wait'
  const isComplete = arrived.length === all.length && away === 0 && !isHeld
  const isChanged = all.some((piece) => piece.arrived !== isThere(piece))

  // What lies on the table is told to the shop at once. From then on the ironer cannot take the order away as a wrong tap
  const toldHere = useRef<Promise<unknown>>(Promise.resolve())
  function put(some: ShopPiece[], there: boolean) {
    setTapped({ ...tapped, ...Object.fromEntries(some.map((piece) => [tapOf(piece), there])) })
    const fresh = some.filter((piece) => !piece.arrived).map((piece) => piece.id)
    if (!there || !fresh.length) return
    toldHere.current = toldHere.current
      .then(() => apiFetch(`/shop/parts/${part.id}/here`, { method: 'POST', body: { arrived: fresh, ready: false } }))
      .catch(() => {
        // Without an answer the tap stays on this phone. It goes out when the list can be loaded again
      })
  }

  // The list was loaded, so there is internet again, and what was ticked without it is told to the shop now
  useEffect(() => {
    const waiting = all.filter((piece) => tapped[tapOf(piece)] && !piece.arrived).map((piece) => piece.id)
    if (!waiting.length) return
    toldHere.current = toldHere.current.then(() => apiFetch(`/shop/parts/${part.id}/here`, { method: 'POST', body: { arrived: waiting, ready: false } })).catch(() => {})
    // Only with a new list. A single tap goes out by itself
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [part])

  async function save(ready: boolean) {
    if (ready) beforeReady()
    const isSaved = await run(
      async () => {
        try {
          await toldHere.current
          await apiFetch(`/shop/parts/${part.id}/check`, { method: 'POST', body: { arrived, ready } })
          setTapped(null)
        } finally {
          await onChanged()
          if (ready) rest()
        }
      },
      ready ? `${order.orderNumber}: ready${isOnly ? '' : `, ${partNames[part.kind]}`}` : 'Saved'
    )
    if (isSaved && ready) onReady()
  }

  /** Those that are not ticked. Without a tag nobody can tell them apart, so any of them is right */
  const notHere = asking ? together(asking).filter((piece) => !isThere(piece)).filter((piece, index, some) => piece.tag || index === some.findIndex((one) => !one.tag)) : []
  return (
    <div className="mt-4">
      {isOnly ? null : <h4 className="font-bold">{partNames[part.kind]}</h4>}
      <ul className="space-y-4">
        {part.lines.map((line) => {
          const now = together(line)
          const special = here(line).map((piece, index) => ({ piece, name: pieceName(piece, index) }))
          const open = now.filter((piece) => !isThere(piece))
          const lost = line.pieces.filter((piece) => piece.mark === 'missing' || piece.mark === 'lost')
          const name = `${line.clothing}, ${line.service}`
          return (
            <li key={line.itemId}>
              <p>
                <strong>{now.length ? `${now.length} × ${line.clothing}` : line.clothing}</strong>
                , {line.service} <FinishPicture finish={line.finish} />
                {line.notes ? <span className="block typed">“{line.notes}”</span> : null}
              </p>
              <div className="mt-2 flex flex-wrap gap-3">
                {now.map((piece, index) => {
                  const there = isThere(piece)
                  return (
                    <button
                      key={piece.id}
                      type="button"
                      disabled={busy}
                      aria-pressed={there}
                      aria-label={`${piece.tag ?? index + 1}: ${name}`}
                      onClick={() => put([piece], !there)}
                      className={cn('flex h-16 min-w-16 items-center justify-center gap-1 rounded-btn border-2 px-3 text-2xl font-bold disabled:opacity-50', there ? 'border-good bg-good text-white' : 'border-dashed border-edge bg-surface')}
                    >
                      {there ? <Check className="h-5 w-5" aria-hidden /> : null}
                      {piece.tag ?? index + 1}
                    </button>
                  )
                })}
                {open.length > 1 ? (
                  <button type="button" disabled={busy} className={`${plainButton} h-16`} aria-label={`All are here: ${name}`} onClick={() => put(open, true)}>
                    All are here
                  </button>
                ) : null}
              </div>
              {special.map(({ piece, name: which }) => (
                <div key={piece.id} className="mt-1">
                  {isAside(piece) ? (
                    <p className="font-bold text-warn">
                      {which} {asideText(piece)}.
                    </p>
                  ) : piece.care || piece.marks.length || piece.notes.length || piece.mark ? (
                    <p>
                      {which}: <PieceWords piece={piece} />
                    </p>
                  ) : null}
                </div>
              ))}
              {open.length > 0 && arrived.length > 0 ? (
                <button type="button" className="btn-text" onClick={() => setAsking(line)}>
                  I cannot find one: {line.clothing}
                </button>
              ) : null}
              {lost.length ? (
                <div className="mt-2 flex flex-wrap items-center gap-2 font-bold text-bad">
                  <p>{lost.length} missing</p>
                  {/* With a tag everybody knows which one it is. Those that were never in the bag have none, and any of them is right */}
                  {lost
                    .filter((piece, index) => piece.tag || index === lost.findIndex((one) => !one.tag))
                    .map((piece) => (
                      <button key={piece.id} type="button" className={plainButton} onClick={() => setFound({ piece, name })}>
                        {piece.tag ? `Tag ${piece.tag} is found` : 'One is found'}
                      </button>
                    ))}
                </div>
              ) : null}
            </li>
          )
        })}
      </ul>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <div className="font-bold">
          <p className={cn('text-lg', isComplete && 'text-good')}>
            {arrived.length} of {pieces(all.length + away)}
          </p>
          {isChanged ? <p className="text-sm text-warn">Not saved yet. The others do not see it.</p> : null}
        </div>
        <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto sm:flex-wrap sm:justify-end">
          <button type="button" className={plainButton} aria-label={`Photos and notes: ${order.orderNumber}`} onClick={() => setIsLooking(true)}>
            Photos and notes
          </button>
          <button type="button" className={plainButton} disabled={busy} aria-label={`One is not good: ${order.orderNumber}`} onClick={() => setIsBad(true)}>
            One is not good
          </button>
          {isChanged && !isComplete ? (
            <button type="button" className={plainButton} disabled={busy} onClick={() => void save(false)}>
              Not ready, save
            </button>
          ) : null}
          <button type="button" className={cn(mainButton, !(isChanged && !isComplete) && 'col-span-2')} disabled={busy || !isComplete} aria-label={`Ready: ${order.orderNumber}${isOnly ? '' : `, ${partNames[part.kind]}`}`} onClick={() => void save(true)}>
            Ready
          </button>
        </div>
      </div>

      {found ? <FoundPiece piece={found.piece} name={found.name} orderNumber={order.orderNumber} onChanged={() => void onChanged()} onClose={() => setFound(null)} /> : null}
      {isBad ? <SendBack order={{ ...order, parts: [part] }} onDone={onChanged} onClose={() => setIsBad(false)} /> : null}
      {isLooking ? (
        <Modal title={`Pieces of ${order.orderNumber.slice(-4)}`} onClose={() => setIsLooking(false)}>
          <PieceButtons order={order} part={part} onChanged={() => void onChanged()} />
        </Modal>
      ) : null}
      {asking ? (
        <MissingDialog orderNumber={order.orderNumber} pieces={notHere.map((piece) => missOf(asking, piece))} onDone={onChanged} onClose={() => setAsking(null)} />
      ) : null}
    </div>
  )
}
