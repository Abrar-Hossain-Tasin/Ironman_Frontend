'use client'

import { Fragment, useCallback, useEffect, useState } from 'react'
import { PieceButtons } from '@/components/shop/piece-buttons'
import { PieceDialog } from '@/components/shop/piece-dialog'
import { OrderHeading, ShopLines } from '@/components/shop/shop-order'
import { StopNote } from '@/components/shop/stop-note'
import { TakeBack, useBoxPlace } from '@/components/shop/take-back'
import { bigMain, plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { ShownOrder } from '@/components/ui/shown-order'
import { TableSkeleton } from '@/components/ui/skeleton'
import { PartBadge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { partNames, pieces } from '@/lib/orders'
import { here, toDo } from '@/lib/pieces'
import { rest, useRest } from '@/lib/rest'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import type { ShopOrder, ShopPart } from '@/types'

const rowsOf = (orders: ShopOrder[]) =>
  // Dry cleaning that is done waits for the shift lead, who chooses the ironer
  orders.flatMap((order) => order.parts.filter((part) => part.step === 'sorted' || (part.step === 'cleaning' && !(part.kind === 'dry_cleaning' && part.washedAt))).map((part) => ({ order, part })))

/** The dry cleaning is the work of the stain expert. The washer says when the washing is done. */
const isToClean = (part: ShopPart) => part.kind === 'dry_cleaning' && part.step === 'cleaning' && part.next !== null

/** For the stain expert: every piece before the work, and what is in the cleaning now. What needs a photo stands first. */
export function Stains() {
  const [orders, setOrders] = useState<ShopOrder[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [unfolded, setUnfolded] = useState<string[]>([])
  const [open, setOpen] = useState<{ order: ShopOrder; pieceId: string } | null>(null)
  const { busy: isWorking, run } = useAction()
  const busy = useRest(isWorking)

  const load = useCallback(async () => {
    try {
      setOrders(await apiFetch<ShopOrder[]>('/shop/stains'))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The list could not be loaded.')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 20)

  const place = useBoxPlace(rowsOf(orders ?? []).filter(({ part }) => isToClean(part)).map(({ part }) => part.id))
  if (!orders) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={4} />
  const rows = rowsOf(orders)
  const withoutPhoto = (row: (typeof rows)[number]) => (row.part.step === 'sorted' ? row.part.lines.flatMap(here).filter((piece) => piece.needsPhoto).length : 0)
  const first = rows.filter((row) => withoutPhoto(row) > 0)
  const groups = [
    { title: 'A photo is missing', rows: first },
    { title: 'Before the work', rows: rows.filter((row) => row.part.step === 'sorted' && !first.includes(row)) },
    { title: 'In the cleaning', rows: rows.filter((row) => row.part.step === 'cleaning') }
  ].filter((group) => group.rows.length)

  const justDone = <TakeBack key={`tap ${place.tap}`} list="/shop/stains" what="cleaned" orders={orders} tap={place.tap} room={place.room} onDone={() => void load()} />

  function cleaned(order: ShopOrder, part: ShopPart) {
    place.measure(part.id)
    void run(async () => {
      try {
        await apiFetch(`/shop/parts/${part.id}/cleaned`, { method: 'POST' })
      } finally {
        await load()
        rest()
      }
    }, `${order.orderNumber} is cleaned`).then((isSaved) => {
      if (isSaved) place.finished(part.id)
    })
  }

  return (
    <div className="space-y-6">
      <ShownOrder list={orders} />
      {place.before === 'top' ? justDone : null}
      {groups.length === 0 ? <p className="card p-5 font-bold">Nothing to look at now.</p> : null}
      {groups.map((group) => (
        <Fragment key={group.title}>
        {place.before === group.rows[0].part.id ? justDone : null}
        <section aria-label={group.title}>
          <h2 className="heading mb-3">
            {group.title}, {group.rows.length === 1 ? '1 order' : `${group.rows.length} orders`}
          </h2>
          <ul className="space-y-5">
            {group.rows.map(({ order, part }, index) => (
              <Fragment key={part.id}>
                {index > 0 && place.before === part.id ? <li>{justDone}</li> : null}
                <li data-order={order.orderId} data-card={part.id} className="card p-5">
                  <OrderHeading order={order}>
                    <PartBadge step={part.step} />
                  </OrderHeading>
                  <p className="mt-1 font-bold">
                    {partNames[part.kind]}, {pieces(part.lines.flatMap(here).length)}
                  </p>
                  {order.specialInstructions ? <p className="note-warn mt-2">“{order.specialInstructions}”</p> : null}
                  <div className="mt-3">
                    {part.kind === 'dry_cleaning' || group.rows === first || unfolded.includes(part.id) ? (
                      <PieceButtons order={order} part={part} onChanged={() => void load()} onOpen={(pieceId) => setOpen({ order, pieceId })} />
                    ) : (
                      <>
                        <ShopLines lines={part.lines} />
                        <button type="button" className={`${plainButton} mt-3`} aria-label={`Look at the pieces: ${order.orderNumber}`} onClick={() => setUnfolded([...unfolded, part.id])}>
                          Look at the pieces
                        </button>
                      </>
                    )}
                  </div>
                  <StopNote order={order} />
                  {part.kind === 'dry_cleaning' && part.step === 'sorted' && part.next && !order.stopped ? <p className="mt-4 font-bold">Waits for the shift lead, who starts the dry cleaning on the board.</p> : null}
                  {isToClean(part) && !order.stopped ? (
                    <button type="button" disabled={busy} aria-label={`${cleanedText(part)}: ${order.orderNumber}`} onClick={() => cleaned(order, part)} className={`${bigMain} mt-4`}>
                      {cleanedText(part)}
                    </button>
                  ) : null}
                </li>
              </Fragment>
            ))}
          </ul>
        </section>
        </Fragment>
      ))}
      {place.before === 'end' ? justDone : null}
      {open ? <PieceDialog key={open.pieceId} order={open.order} pieceId={open.pieceId} onChanged={() => void load()} onClose={() => setOpen(null)} /> : null}
    </div>
  )
}

function cleanedText(part: ShopPart) {
  const count = part.lines.flatMap((line) => toDo(line, 'cleaning')).length
  return count ? `Cleaned, all ${count}` : 'Cleaned'
}
