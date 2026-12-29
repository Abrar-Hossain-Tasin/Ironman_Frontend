'use client'

import { useState } from 'react'
import { Camera } from 'lucide-react'
import { PieceDialog } from '@/components/shop/piece-dialog'
import { answerOf, asideText, careNames, here, isAside, pieceName, signsOf } from '@/lib/pieces'
import { useUnsentList } from '@/lib/use-unsent'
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
  const notSent = useUnsentList().map((one) => one.pieceId)
  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-2">
        {part.lines.flatMap((line) =>
          here(line).map((piece, index) => (
            <li key={piece.id}>
              <button
                type="button"
                onClick={() => (onOpen ?? setOpen)(piece.id)}
                className={cn('option flex min-h-14 w-full items-center justify-between gap-2 px-4 py-2', piece.needsPhoto && 'border-warn bg-warn-soft')}
              >
                <span>
                  <strong className="text-lg">{pieceName(piece, index)}</strong> <span>{line.clothing}</span>
                  <PieceWords piece={piece} />
                  {notSent.includes(piece.id) ? <span className="block text-sm font-bold text-warn">Not sent yet</span> : null}
                </span>
                {piece.needsPhoto || piece.photos.length ? (
                  <span className={cn('flex flex-none items-center gap-1 text-sm font-bold', piece.photos.length ? 'text-good' : 'text-warn')}>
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
  return words.length ? <span className="block text-sm font-bold text-bad">{words.join(', ')}</span> : null
}
