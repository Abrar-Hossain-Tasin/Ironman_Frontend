'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { useAuthStore } from '@/lib/auth-store'
import { menuOf, officeOrderPage } from '@/lib/menu'

/**
 * For a list that a message can open with ?order=. The card of this order (data-order) moves into view and lights up.
 *
 * @param by a single piece instead, with ?piece= and data-piece
 * @param list what the page shows. When it changes, this looks again
 */
export function ShownOrder({ list, by = 'order' }: { list: unknown; by?: 'order' | 'piece' }) {
  const order = useSearchParams().get(by)
  const user = useAuthStore((state) => state.user)
  const found = useRef<string | null>(null)
  const [isMissing, setIsMissing] = useState(false)
  /** Somebody has read the note about this one. */
  const [read, setRead] = useState<string | null>(null)

  useEffect(() => {
    if (!order || found.current === order) return
    const card = document.querySelector<HTMLElement>(`[data-${by}="${CSS.escape(order)}"]`)
    setIsMissing(!card)
    if (!card) return
    found.current = order
    card.scrollIntoView({ block: 'center' })
    // Whoever hears the page goes on from here
    card.tabIndex = -1
    card.focus({ preventScroll: true })
    card.animate([{ backgroundColor: '#fbefc4', offset: 0 }, { backgroundColor: '#fbefc4', offset: 0.4 }], 5000)
  }, [order, list, by])

  if (!order || !isMissing || read === order) return null
  return (
    <div role="status" className="note-warn mb-5 flex flex-wrap items-center justify-between gap-x-3 font-bold">
      <p>
      {by === 'piece' ? 'This piece is not on your list any more.' : 'This order is not on this list now.'}{' '}
      {by === 'order' && menuOf(user).some((item) => item.href === '/admin/orders') ? (
        <Link href={officeOrderPage(order)} className="link">
          Open the order
        </Link>
      ) : null}
      </p>
      <button type="button" className="btn-text" onClick={() => setRead(order)}>
        OK
      </button>
    </div>
  )
}
