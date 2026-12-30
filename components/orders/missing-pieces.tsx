import Link from 'next/link'
import { momentText } from '@/lib/days'
import { lastPlaceText } from '@/lib/last-place'
import type { OrderResponse } from '@/types'

/** What nobody finds at the moment. The other pieces go on. */
export function MissingPieces({ order }: { order: OrderResponse }) {
  if (order.missingPieces.length === 0) return null
  return (
    <ul className="note-bad mt-2 space-y-1 text-sm">
      {order.missingPieces.map((piece, index) => (
        <li key={index}>
          <strong>
            Missing: 1 × {piece.clothing}, {piece.service}.
          </strong>{' '}
          We are looking for it since {momentText(piece.since)}.
          <span className="block">{`If we do not find it by ${momentText(piece.until)}, it counts as lost. Then we pay for it by our rules, and you do not have to report it.`}</span>
          {piece.lastPerson ? lastPlaceText(piece.lastPlace, piece.lastPerson) : ''}
        </li>
      ))}
      <li>
        <Link href="/legal/refund-policy" className="link inline-flex min-h-11 items-center">
          How we pay for lost items
        </Link>
      </li>
    </ul>
  )
}
