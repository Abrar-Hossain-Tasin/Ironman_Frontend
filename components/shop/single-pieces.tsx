'use client'

import { useCallback, useEffect, useState } from 'react'
import { ChooseIroner } from '@/components/shop/choose-ironer'
import { PieceDialog, PieceSigns, QuestionText } from '@/components/shop/piece-dialog'
import { SendBack } from '@/components/shop/send-back'
import { OrderHeading } from '@/components/shop/shop-order'
import { FinishPicture } from '@/components/orders/finish-picture'
import { mainButton, plainButton } from '@/components/ui/form'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { asideText } from '@/lib/pieces'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import type { ShopOrder, SinglePiece, TaggedPieceResponse } from '@/types'

const isAtThePacker = ({ piece }: SinglePiece) => piece.later && (!piece.mark || piece.mark === 'refused')

type SinglePiecesProps = {
  /** The packer sees only what is at the final check, the ironer and the washer only the own ones. */
  only?: 'final_check' | 'ironing' | 'cleaning'
  title: string
  /** What stands there if nothing goes its own way. */
  empty?: string
  onChanged?: () => void
}

/** Pieces that go their own way: they wait for an answer, are done again, or follow after the parcel. */
export function SinglePieces({ only, title, empty, onChanged }: SinglePiecesProps) {
  const finishes = useRight('FINISH_PIECE')
  const packs = useRight('PACK')
  const [singles, setSingles] = useState<SinglePiece[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [choosing, setChoosing] = useState<SinglePiece | null>(null)
  const [open, setOpen] = useState<TaggedPieceResponse | null>(null)
  const [bad, setBad] = useState<{ order: ShopOrder; pieceId: string } | null>(null)
  const { busy, run } = useAction()

  const load = useCallback(async () => {
    try {
      setSingles(await apiFetch<SinglePiece[]>('/shop/single-pieces'))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The single pieces could not be loaded.')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 20, !choosing && !open && !bad)

  if (!singles) return error ? <p className="font-semibold text-ironman-red">{error}</p> : empty ? <TableSkeleton rows={3} /> : null
  const shown = singles.filter((one) => only !== 'final_check' || isAtThePacker(one))
  if (shown.length === 0 && !empty) return null

  function change(path: string, body: Record<string, unknown> | null, done: string) {
    void run(async () => {
      try {
        await apiFetch(path, { method: 'POST', body })
      } finally {
        setChoosing(null)
        await load()
        onChanged?.()
      }
    }, done)
  }

  function finish(single: SinglePiece, ironerId?: string) {
    if (single.chooseIroner && !ironerId) setChoosing(single)
    else change(`/shop/pieces/${single.piece.id}/done`, { from: single.piece.mark, ironerId }, single.piece.mark === 'again_cleaning' ? 'Cleaned' : 'Ironed. It goes to the packer')
  }

  return (
    <section aria-label={title} className="mb-6">
      <h2 className="mb-3 text-lg font-bold text-ironman-navy">
        {title}
        {shown.length ? `, ${shown.length}` : ''}
      </h2>
      {shown.length === 0 ? <p className="rounded-lg bg-white p-5 font-semibold text-ironman-navy shadow-soft">{empty}</p> : null}
      <ul className="space-y-3">
        {shown.map((single) => {
          const { piece, order } = single
          const name = `${piece.tag ? `Tag ${piece.tag}, ` : ''}${single.clothing}, ${order.orderNumber}`
          return (
            <li key={piece.id} className="rounded-lg border border-yellow-400 bg-white p-4 shadow-soft">
              <OrderHeading order={order} />
              <p className="mt-2 text-lg text-gray-700">
                {piece.tag ? <strong className="text-2xl text-ironman-navy">Tag {piece.tag} </strong> : null}
                <strong className="text-ironman-navy">{single.clothing}</strong>, {single.service} <FinishPicture finish={single.finish} />
              </p>
              <p className="font-semibold text-yellow-800">This piece {isAtThePacker(single) ? 'is at the final check and comes after the parcel' : asideText(piece)}.</p>
              <PieceSigns piece={piece} big />
              {piece.mark === 'waiting' ? <QuestionText piece={piece} /> : null}
              <div className="mt-3 flex flex-wrap gap-2">
                {finishes && (piece.mark === 'again_cleaning' || piece.mark === 'again_ironing') ? (
                  <button type="button" className={mainButton} disabled={busy} aria-label={`${piece.mark === 'again_cleaning' ? 'Cleaned' : 'Ironed'}: ${name}`} onClick={() => finish(single)}>
                    {piece.mark === 'again_cleaning' ? 'Cleaned' : 'Ironed'}
                  </button>
                ) : null}
                {packs && isAtThePacker(single) ? (
                  <button type="button" className={mainButton} disabled={busy} aria-label={`It is good: ${name}`} onClick={() => change(`/shop/pieces/${piece.id}/accept`, null, 'Packed')}>
                    It is good
                  </button>
                ) : null}
                {packs && isAtThePacker(single) && piece.mark !== 'refused' ? (
                  <button type="button" className={plainButton} disabled={busy} aria-label={`Send back: ${name}`} onClick={() => void run(async () => setBad({ order: await apiFetch<ShopOrder>(`/shop/orders/${order.orderId}`), pieceId: piece.id }))}>
                    Send it back
                  </button>
                ) : null}
                {piece.tag ? (
                  <button type="button" className={plainButton} disabled={busy} aria-label={`Open: ${name}`} onClick={() => void run(async () => setOpen(await apiFetch<TaggedPieceResponse>(`/shop/tags/${piece.tag}`)))}>
                    Photos and notes
                  </button>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
      {choosing ? <ChooseIroner now={null} busy={busy} onChoose={(id) => finish(choosing, id)} onClose={() => setChoosing(null)} /> : null}
      {open ? <PieceDialog order={open.order} pieceId={open.pieceId} onChanged={() => void load()} onClose={() => setOpen(null)} /> : null}
      {bad ? <SendBack order={bad.order} pieceId={bad.pieceId} onDone={load} onClose={() => setBad(null)} /> : null}
    </section>
  )
}
