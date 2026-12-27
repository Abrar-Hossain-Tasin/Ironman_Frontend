'use client'

import { useCallback, useEffect, useState } from 'react'
import { ChooseIroner } from '@/components/shop/choose-ironer'
import { PieceDialog, PieceSigns, QuestionText } from '@/components/shop/piece-dialog'
import { SendBack } from '@/components/shop/send-back'
import { OrderHeading } from '@/components/shop/shop-order'
import { FinishPicture } from '@/components/orders/finish-picture'
import { mainButton, plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { useAuthStore, useRight } from '@/lib/auth-store'
import { asideText, tagText } from '@/lib/pieces'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import type { ShopOrder, SinglePiece, TaggedPieceResponse } from '@/types'

const isAtThePacker = ({ piece }: SinglePiece) => piece.later && (!piece.mark || piece.mark === 'refused')
/** The rest of its order is still in work. The packer keeps it, so that it does not get lost. */
const isToKeep = ({ piece }: SinglePiece) => !piece.later && piece.mark === 'refused'

const nameOf = (one: SinglePiece) => `${one.clothing}, ${one.service}`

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
  const me = useAuthStore((state) => state.user?.fullName)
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

  if (!singles) return error ? <LoadError text={error} onRetry={load} /> : empty ? <TableSkeleton rows={3} /> : null
  const all = singles.filter((one) => only !== 'final_check' || isAtThePacker(one) || isToKeep(one))
  if (all.length === 0 && !empty) return null
  const shown = all.filter((one) => !isToKeep(one))
  const kept = [...new Set(all.filter(isToKeep).map((one) => one.order.orderId))].map((id) => all.filter((one) => isToKeep(one) && one.order.orderId === id))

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
      <h2 className="heading mb-3">
        {title}
        {all.length ? `, ${all.length}` : ''}
      </h2>
      {all.length === 0 ? <p className="card p-5 font-bold">{empty}</p> : null}
      <ul className="space-y-5">
        {shown.map((single) => {
          const { piece, order } = single
          const name = `${piece.tag ? `Tag ${piece.tag}, ` : ''}${single.clothing}, ${order.orderNumber}`
          return (
            <li key={piece.id} data-order={order.orderId} className="card border-2 border-warn/40 p-5">
              <OrderHeading order={order} />
              <p className="mt-2 text-lg">
                {piece.tag ? <strong className="text-2xl">Tag {piece.tag} </strong> : null}
                <strong>{single.clothing}</strong>, {single.service} <FinishPicture finish={single.finish} />
              </p>
              <p className="font-bold text-warn">
                {`This piece ${isAtThePacker(single) ? 'is at the final check and comes after the parcel' : asideText(piece, me)}.`}
              </p>
              <PieceSigns piece={piece} big />
              {piece.mark === 'waiting' ? <QuestionText piece={piece} /> : null}
              <div className="mt-4 flex flex-wrap gap-3">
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
        {kept.map((some) => (
          <li key={some[0].order.orderId} data-order={some[0].order.orderId} className="card p-5">
            <OrderHeading order={some[0].order} />
            <ul className="mt-2 text-lg">
              {[...new Set(some.map(nameOf))].map((name) => {
                const same = some.filter((one) => nameOf(one) === name)
                const tags = tagText(same.map((one) => one.piece.tag))
                return (
                  <li key={name}>
                    <strong>{`${same.length} × ${name}`}</strong> <span>{tags ? `Tag ${tags}` : 'without a tag'}</span>
                  </li>
                )
              })}
            </ul>
            <p className="font-bold text-warn">These go back without work. Keep them at the final check until the rest of the order is there.</p>
          </li>
        ))}
      </ul>
      {choosing ? <ChooseIroner now={null} busy={busy} onChoose={(id) => finish(choosing, id)} onClose={() => setChoosing(null)} /> : null}
      {open ? <PieceDialog order={open.order} pieceId={open.pieceId} onChanged={() => void load()} onClose={() => setOpen(null)} /> : null}
      {bad ? <SendBack order={bad.order} pieceId={bad.pieceId} onDone={load} onClose={() => setBad(null)} /> : null}
    </section>
  )
}
