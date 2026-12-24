'use client'

import { useState } from 'react'
import { Camera } from 'lucide-react'
import { PieceDialog } from '@/components/shop/piece-dialog'
import { answerOf, asideText, careNames, here, isAside, pieceName, signsOf } from '@/lib/pieces'
import { cn } from '@/lib/utils'
import type { ShopOrder, ShopPart, ShopPiece } from '@/types'

type PieceButtonsProps = {
  order: ShopOrder
  part: ShopPart
  onChanged: () => void
  /** For a list that is sorted anew after a change. Then the list itself keeps the piece open. */
  onOpen?: (pieceId: string) => void
}

/** One line for every piece of a part, with everything that is special about it. A tap opens it. */
export function PieceButtons({ order, part, onChanged, onOpen }: PieceButtonsProps) {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <>
      <ul className="grid gap-2 sm:grid-cols-2">
        {part.lines.flatMap((line) =>
          here(line).map((piece, index) => (
            <li key={piece.id}>
              <button
                type="button"
                onClick={() => (onOpen ?? setOpen)(piece.id)}
                className={cn('focus-ring flex min-h-14 w-full items-center justify-between gap-2 rounded-lg border-2 px-3 py-2 text-left', piece.needsPhoto ? 'border-yellow-400 bg-yellow-50' : 'border-ironman-navy-100 bg-white')}
              >
                <span>
                  <strong className="text-lg text-ironman-navy">{pieceName(piece, index)}</strong> <span className="text-gray-700">{line.clothing}</span>
                  <PieceWords piece={piece} />
                </span>
                {piece.needsPhoto || piece.photos.length ? (
                  <span className={cn('flex shrink-0 items-center gap-1 text-sm font-semibold', piece.photos.length ? 'text-green-700' : 'text-yellow-800')}>
                    <Camera className="h-5 w-5" aria-hidden /> {piece.photos.length || 'Photo'}
                  </span>
                ) : null}
              </button>
            </li>
          ))
        )}
      </ul>
      {open ? <PieceDialog order={order} pieceId={open} onChanged={onChanged} onClose={() => setOpen(null)} /> : null}
    </>
  )
}

/** The short form of everything that is special. */
export function PieceWords({ piece }: { piece: ShopPiece }) {
  const words = [piece.care && piece.care !== 'normal' ? careNames[piece.care] : null, ...signsOf(piece), answerOf(piece), isAside(piece) || piece.mark === 'refused' ? asideText(piece) : null].filter(Boolean)
  return words.length ? <span className="block text-sm font-semibold text-ironman-red">{words.join(', ')}</span> : null
}
