import { momentText } from '@/lib/days'
import type { OrderResponse } from '@/types'

const places: Record<string, string> = {
  with_delivery_man_to_shop: 'on the way to the shop',
  sorted: 'sorting',
  cleaning: 'cleaning',
  ironing: 'ironing',
  final_check: 'the final check',
  packed: 'the packed parcels'
}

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
          {piece.lastPerson ? ` Last place: ${places[piece.lastPlace] ?? piece.lastPlace}, ${piece.lastPerson}.` : ''}
        </li>
      ))}
    </ul>
  )
}
