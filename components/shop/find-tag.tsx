'use client'

import { useState } from 'react'
import { PieceDialog } from '@/components/shop/piece-dialog'
import { inputStyle, plainButton } from '@/components/ui/form'
import { Modal } from '@/components/ui/modal'
import { OrderHeading } from '@/components/shop/shop-order'
import { Badge, StatusBadge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { goingBack } from '@/lib/orders'
import { placeNames } from '@/lib/pieces'
import { useAction } from '@/lib/use-action'
import { cn } from '@/lib/utils'
import type { ShopHeading, TaggedPieceResponse } from '@/types'

/**
 * A loose piece lies on the table. The number on its tag says whose it is and where it should be.
 *
 * @param isFolded on a phone only a button, for who has much else on the page
 */
export function FindTag({ isFolded = false }: { isFolded?: boolean }) {
  const [isOpen, setIsOpen] = useState(!isFolded)
  const [number, setNumber] = useState('')
  const [found, setFound] = useState<TaggedPieceResponse | null>(null)
  const [orders, setOrders] = useState<ShopHeading[] | null>(null)
  const { busy, run } = useAction()

  return (
    <>
      {isOpen ? null : (
        <button type="button" className={`${plainButton} mb-5 w-full sm:hidden`} onClick={() => setIsOpen(true)}>
          Find a tag or an order
        </button>
      )}
      <form
        className={cn('mb-5 flex flex-wrap items-center gap-3', isOpen || 'max-sm:hidden')}
        onSubmit={(event) => {
          event.preventDefault()
          void run(async () => setFound(await apiFetch<TaggedPieceResponse>(`/shop/tags/${Number(number)}`)))
        }}
      >
        <label className="flex min-w-0 flex-wrap items-center gap-x-3 text-sm font-bold text-muted">
          Tag or order
          <input className={`${inputStyle} !mt-0 !w-28 text-lg`} type="number" inputMode="numeric" min={1} max={99999} value={number} onChange={(event) => setNumber(event.target.value)} required />
        </label>
        <button type="submit" className={`${plainButton} min-h-12`} disabled={busy || !number}>
          Whose is it?
        </button>
        <button
          type="button"
          className={`${plainButton} min-h-12`}
          disabled={busy || !number}
          onClick={() => void run(async () => setOrders(await apiFetch<ShopHeading[]>(`/shop/orders?number=${Number(number)}`)))}
        >
          Where is this order?
        </button>
      </form>
      {found ? (
        <PieceDialog
          order={found.order}
          pieceId={found.pieceId}
          place={`It should be here: ${placeNames[found.place] ?? found.place}${found.person ? `, ${found.person}` : ''}`}
          onChanged={() => {}}
          onClose={() => {
            setFound(null)
            setNumber('')
          }}
        />
      ) : null}
      {orders ? (
        <Modal title={`Order ${number}`} onClose={() => setOrders(null)}>
          {orders.length === 0 ? <p className="font-bold">No order has this number.</p> : null}
          <ul className="lines">
            {orders.map((order) => (
              <li key={order.orderId} className="py-3">
                <OrderHeading order={order}>
                  {order.goesBack ? <Badge {...goingBack} /> : <StatusBadge status={order.status} />}
                </OrderHeading>
                {order.ironers.length ? (
                  <p className="mt-1 text-sm">
                    <span>Being ironed by</span> <strong translate="no">{order.ironers.join(', ')}</strong>
                  </p>
                ) : null}
                {order.missing ? <p className="mt-1 text-sm font-bold text-bad">{order.missing === 1 ? '1 piece is missing' : `${order.missing} pieces are missing`}</p> : null}
              </li>
            ))}
          </ul>
        </Modal>
      ) : null}
    </>
  )
}
