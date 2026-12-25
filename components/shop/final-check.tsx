'use client'

import { useCallback, useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { FinishPicture } from '@/components/orders/finish-picture'
import { PieceButtons, PieceWords } from '@/components/shop/piece-buttons'
import { SendBack } from '@/components/shop/send-back'
import { OrderHeading } from '@/components/shop/shop-order'
import { MissingList } from '@/components/shop/missing-list'
import { StopNote } from '@/components/shop/stop-note'
import { SinglePieces } from '@/components/shop/single-pieces'
import { mainButton, plainButton } from '@/components/ui/form'
import { Modal } from '@/components/ui/modal'
import { TableSkeleton } from '@/components/ui/skeleton'
import { PartBadge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { partNames, pieces } from '@/lib/orders'
import { asideText, here, isAside, pieceName, together } from '@/lib/pieces'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { cn } from '@/lib/utils'
import type { ShopLine, ShopOrder, ShopPart } from '@/types'

/** Every piece is tapped when it lies on the table. "Ready" can only be chosen when all of them are there. */
export function FinalCheck() {
  const [orders, setOrders] = useState<ShopOrder[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setOrders(await apiFetch<ShopOrder[]>('/shop/checks'))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The list could not be loaded.')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 20)

  if (!orders) return error ? <p className="font-semibold text-ironman-red">{error}</p> : <TableSkeleton rows={4} />

  return (
    <section aria-label="Final check" className="space-y-4">
      <SinglePieces only="final_check" title="Come after the parcel" onChanged={() => void load()} />
      {orders.length === 0 ? <p className="rounded-lg bg-white p-5 font-semibold text-ironman-navy shadow-soft">Nothing waits for the final check.</p> : null}
      {orders.map((order) => (
        <article key={order.orderId} className="rounded-lg border border-ironman-navy-100 bg-white p-4 shadow-soft" aria-label={order.orderNumber}>
          <OrderHeading order={order} />
          <StopNote order={order} />
          {order.specialInstructions ? <p className="mt-2 rounded-lg bg-yellow-50 px-3 py-2 text-sm text-gray-700">“{order.specialInstructions}”</p> : null}
          {order.parts.map((part) =>
            part.step === 'final_check' ? (
              <PartCheck key={part.id} order={order} part={part} isOnly={order.parts.length === 1} onChanged={load} />
            ) : (
              <div key={part.id} className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gray-100 px-3 py-3 text-gray-700">
                <p>
                  <strong>{partNames[part.kind]}</strong>, {pieces(part.lines.flatMap(here).length)}
                </p>
                <PartBadge step={part.step} />
              </div>
            )
          )}
        </article>
      ))}
      <MissingList orders={orders} onChanged={() => void load()} />
    </section>
  )
}

type PartCheckProps = { order: ShopOrder; part: ShopPart; isOnly: boolean; onChanged: () => Promise<void> }

function PartCheck({ order, part, isOnly, onChanged }: PartCheckProps) {
  const all = part.lines.flatMap(together)
  // They come back alone, and the parcel waits for them, unless the customer takes the others first
  const away = part.lines.flatMap(here).filter((piece) => isAside(piece) && !piece.later).length
  // Only what this person has tapped. The rest comes from the backend, so two people can check at once
  const [tapped, setTapped] = useState<Record<string, boolean>>({})
  const [asking, setAsking] = useState<ShopLine | null>(null)
  const [isBad, setIsBad] = useState(false)
  const [isLooking, setIsLooking] = useState(false)
  const { busy, run } = useAction()
  const isThere = (id: string) => tapped[id] ?? all.find((piece) => piece.id === id)?.arrived ?? false
  const arrived = all.filter((piece) => isThere(piece.id)).map((piece) => piece.id)
  const isHeld = order.stopped === 'count' || order.stopped === 'wait'
  const isComplete = arrived.length === all.length && away === 0 && !isHeld
  const isChanged = all.some((piece) => piece.arrived !== isThere(piece.id))

  const put = (ids: string[], there: boolean) => setTapped((old) => ({ ...old, ...Object.fromEntries(ids.map((id) => [id, there])) }))

  function save(ready: boolean) {
    void run(
      async () => {
        try {
          await apiFetch(`/shop/parts/${part.id}/check`, { method: 'POST', body: { arrived, ready } })
          setTapped({})
        } finally {
          await onChanged()
        }
      },
      ready ? `${order.orderNumber}: ready${isOnly ? '' : `, ${partNames[part.kind]}`}` : 'Saved'
    )
  }

  function report(id: string, what: 'missing' | 'found') {
    void run(
      async () => {
        await apiFetch(`/shop/pieces/${id}/${what}`, { method: 'POST' })
        setAsking(null)
        await onChanged()
      },
      what === 'missing' ? 'The office and the owner know it now' : 'Found'
    )
  }

  return (
    <div className="mt-4">
      {isOnly ? null : <h4 className="font-bold text-ironman-navy">{partNames[part.kind]}</h4>}
      <ul className="space-y-4">
        {part.lines.map((line) => {
          const now = together(line)
          const special = here(line).map((piece, index) => ({ piece, name: pieceName(piece, index) }))
          const open = now.filter((piece) => !isThere(piece.id))
          const lost = line.pieces.filter((piece) => piece.mark === 'missing' || piece.mark === 'lost')
          const name = `${line.clothing}, ${line.service}`
          return (
            <li key={line.itemId}>
              <p className="text-gray-700">
                <strong className="text-ironman-navy">
                  {now.length} × {line.clothing}
                </strong>
                , {line.service} <FinishPicture finish={line.finish} />
                {line.notes ? <span className="block">“{line.notes}”</span> : null}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {now.map((piece, index) => {
                  const there = isThere(piece.id)
                  return (
                    <button
                      key={piece.id}
                      type="button"
                      aria-pressed={there}
                      aria-label={`${name}, ${piece.tag ? `tag ${piece.tag}` : `piece ${index + 1}`}`}
                      onClick={() => put([piece.id], !there)}
                      className={cn('focus-ring flex h-16 min-w-16 items-center justify-center gap-1 rounded-lg border-2 px-2 text-2xl font-bold', there ? 'border-green-700 bg-green-700 text-white' : 'border-dashed border-ironman-navy text-ironman-navy')}
                    >
                      {there ? <Check className="h-5 w-5" aria-hidden /> : null}
                      {piece.tag ?? index + 1}
                    </button>
                  )
                })}
                {open.length > 1 ? (
                  <button type="button" className={`${plainButton} h-16`} aria-label={`All are here: ${name}`} onClick={() => put(open.map((piece) => piece.id), true)}>
                    All are here
                  </button>
                ) : null}
              </div>
              {special.map(({ piece, name: which }) => (
                <div key={piece.id} className="mt-1">
                  {isAside(piece) ? (
                    <p className="font-semibold text-yellow-800">
                      {which} {asideText(piece)}.
                    </p>
                  ) : piece.care || piece.marks.length || piece.notes.length || piece.mark ? (
                    <p className="text-gray-700">
                      {which}: <PieceWords piece={piece} />
                    </p>
                  ) : null}
                </div>
              ))}
              {open.length > 0 && arrived.length > 0 ? (
                <button type="button" className="focus-ring tap-target rounded text-sm font-semibold text-ironman-red" onClick={() => setAsking(line)}>
                  I cannot find one: {line.clothing}
                </button>
              ) : null}
              {lost.length ? (
                <p className="mt-2 flex flex-wrap items-center gap-2 font-semibold text-ironman-red">
                  {lost.length} missing
                  <button type="button" disabled={busy} className={plainButton} onClick={() => report(lost[0].id, 'found')}>
                    One is found
                  </button>
                </p>
              ) : null}
            </li>
          )
        })}
      </ul>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-ironman-navy-100 pt-3">
        <p className={cn('text-lg font-bold', isComplete ? 'text-green-700' : 'text-ironman-navy')}>
          {arrived.length} of {pieces(all.length + away)}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className={plainButton} aria-label={`Photos and notes: ${order.orderNumber}`} onClick={() => setIsLooking(true)}>
            Photos and notes
          </button>
          <button type="button" className={plainButton} disabled={busy} aria-label={`Send one piece back: ${order.orderNumber}`} onClick={() => setIsBad(true)}>
            One is not good
          </button>
          {isChanged && !isComplete ? (
            <button type="button" className={plainButton} disabled={busy} onClick={() => save(false)}>
              Not ready, save
            </button>
          ) : null}
          <button type="button" className={mainButton} disabled={busy || !isComplete} aria-label={`Ready: ${order.orderNumber}${isOnly ? '' : `, ${partNames[part.kind]}`}`} onClick={() => save(true)}>
            Ready
          </button>
        </div>
      </div>

      {isBad ? <SendBack order={{ ...order, parts: [part] }} onDone={onChanged} onClose={() => setIsBad(false)} /> : null}
      {isLooking ? (
        <Modal title={`Pieces of ${order.orderNumber.slice(-4)}`} onClose={() => setIsLooking(false)}>
          <PieceButtons order={order} part={part} onChanged={() => void onChanged()} />
        </Modal>
      ) : null}
      {asking ? (
        <Modal title="A piece is missing" onClose={() => setAsking(null)}>
          <p className="text-gray-700">
            1 × {asking.clothing}, {asking.service}, of {order.orderNumber}. The office, the owner and the customer get a message now, and the other pieces can go on. The customer pays for it only when it is found.
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className={plainButton} onClick={() => setAsking(null)}>
              I look again
            </button>
            <button type="button" className={mainButton} disabled={busy} onClick={() => report(together(asking).filter((piece) => !isThere(piece.id))[0].id, 'missing')}>
              It is missing
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
