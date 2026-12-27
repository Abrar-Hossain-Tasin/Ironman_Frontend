'use client'

import { useCallback, useEffect, useState } from 'react'
import { PieceButtons } from '@/components/shop/piece-buttons'
import { PieceDialog } from '@/components/shop/piece-dialog'
import { OrderHeading, ShopLines } from '@/components/shop/shop-order'
import { plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { ShownOrder } from '@/components/ui/shown-order'
import { TableSkeleton } from '@/components/ui/skeleton'
import { PartBadge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { partNames, pieces } from '@/lib/orders'
import { here } from '@/lib/pieces'
import { useRefresh } from '@/lib/use-refresh'
import type { ShopOrder } from '@/types'

/** For the stain expert: every piece before the work, and what is in the cleaning now. What needs a photo stands first. */
export function Stains() {
  const [orders, setOrders] = useState<ShopOrder[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [unfolded, setUnfolded] = useState<string[]>([])
  const [open, setOpen] = useState<{ order: ShopOrder; pieceId: string } | null>(null)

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

  if (!orders) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={4} />
  const rows = orders.flatMap((order) => order.parts.filter((part) => part.step === 'sorted' || part.step === 'cleaning').map((part) => ({ order, part })))
  const withoutPhoto = (row: (typeof rows)[number]) => (row.part.step === 'sorted' ? row.part.lines.flatMap(here).filter((piece) => piece.needsPhoto).length : 0)
  const first = rows.filter((row) => withoutPhoto(row) > 0)
  const groups = [
    { title: 'A photo is missing', rows: first },
    { title: 'Before the work', rows: rows.filter((row) => row.part.step === 'sorted' && !first.includes(row)) },
    { title: 'In the cleaning', rows: rows.filter((row) => row.part.step === 'cleaning') }
  ].filter((group) => group.rows.length)

  return (
    <div className="space-y-6">
      <ShownOrder list={orders} />
      {groups.length === 0 ? <p className="card p-5 font-bold">Nothing to look at now.</p> : null}
      {groups.map((group) => (
        <section key={group.title} aria-label={group.title}>
          <h2 className="heading mb-3">
            {group.title}, {group.rows.length === 1 ? '1 order' : `${group.rows.length} orders`}
          </h2>
          <ul className="space-y-5">
            {group.rows.map(({ order, part }) => (
              <li key={part.id} data-order={order.orderId} className="card p-5">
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
              </li>
            ))}
          </ul>
        </section>
      ))}
      {open ? <PieceDialog key={open.pieceId} order={open.order} pieceId={open.pieceId} onChanged={() => void load()} onClose={() => setOpen(null)} /> : null}
    </div>
  )
}
