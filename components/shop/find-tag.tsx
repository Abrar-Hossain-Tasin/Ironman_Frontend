'use client'

import { useEffect, useRef, useState } from 'react'
import { PieceDialog } from '@/components/shop/piece-dialog'
import { inputStyle, plainButton } from '@/components/ui/form'
import { Modal } from '@/components/ui/modal'
import { OrderHeading } from '@/components/shop/shop-order'
import { Badge, StatusBadge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { goingBack, pieces } from '@/lib/orders'
import { inTheOrderOfTheWork, placeNames } from '@/lib/pieces'
import { useAction } from '@/lib/use-action'
import { cn, latinDigits } from '@/lib/utils'
import type { FoundOrder, TaggedPieceResponse } from '@/types'

/**
 * A loose piece lies on the table. The number on its tag says whose it is and where it should be.
 *
 * @param isFolded on a phone only a button, for who has much else on the page
 */
export function FindTag({ isFolded = false }: { isFolded?: boolean }) {
  const [isOpen, setIsOpen] = useState(!isFolded)
  const [number, setNumber] = useState('')
  const [found, setFound] = useState<TaggedPieceResponse | null>(null)
  const [orders, setOrders] = useState<FoundOrder[] | null>(null)
  const { busy, run } = useAction()
  const field = useRef<HTMLInputElement>(null)
  // The button that opened it is gone. Whoever pressed it wants to type
  useEffect(() => {
    if (isFolded && isOpen) field.current?.focus()
  }, [isFolded, isOpen])
  const typed = latinDigits(number).trim()
  /** A bag has a letter in its number. "B12" is not the order 12, which belongs to somebody else */
  const isTag = /^\d+$/.test(typed)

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
          void run(async () => setFound(await apiFetch<TaggedPieceResponse>(`/shop/tags/${Number(typed)}`)))
        }}
      >
        <label className="flex min-w-0 flex-wrap items-center gap-x-3 text-sm font-bold text-muted">
          Tag, order or bag
          <input ref={field} className={`${inputStyle} !mt-0 !w-32 text-lg`} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={20} value={number} onChange={(event) => setNumber(event.target.value)} required />
        </label>
        <button type="submit" className={`${plainButton} min-h-12`} disabled={busy || !isTag}>
          Whose is it?
        </button>
        <button
          type="button"
          className={`${plainButton} min-h-12`}
          disabled={busy || !/\d/.test(typed)}
          onClick={() => void run(async () => setOrders(await apiFetch<FoundOrder[]>(`/shop/orders?number=${encodeURIComponent(typed)}`)))}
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
        <Modal
          title={isTag ? `Order ${typed}` : `Bag ${typed.toUpperCase()}`}
          onClose={() => {
            setOrders(null)
            setNumber('')
          }}
        >
          {orders.length === 0 ? <p className="font-bold">No order has this number.</p> : null}
          <ul className="lines">
            {orders.map((order) => (
              <li key={order.orderId} className="py-3">
                <OrderHeading order={order}>
                  {order.goesBack ? <Badge {...goingBack} /> : <StatusBadge status={order.status} />}
                </OrderHeading>
                <ul className="mt-2 space-y-1">
                  {inTheOrderOfTheWork(order.places).map(({ place, person, pieces: count }) => {
                    const isGone = place === 'missing' || place === 'lost'
                    return (
                      <li key={place + person} className={cn('flex justify-between gap-3', isGone && 'font-bold text-bad')}>
                        <span>
                          <span>{placeNames[place] ?? place}</span>
                          {person ? <strong className="block">{isGone ? `${person} had it last` : <span translate="no">{person}</span>}</strong> : null}
                        </span>
                        <span className="flex-none">{pieces(count)}</span>
                      </li>
                    )
                  })}
                </ul>
              </li>
            ))}
          </ul>
        </Modal>
      ) : null}
    </>
  )
}
