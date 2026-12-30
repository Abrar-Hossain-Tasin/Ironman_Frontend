'use client'

import { useCallback, useEffect, useState } from 'react'
import { ChooseIroner } from '@/components/shop/choose-ironer'
import { MissingDialog } from '@/components/shop/missing-dialog'
import { PieceDialog, PieceSigns, QuestionText } from '@/components/shop/piece-dialog'
import { SendBack } from '@/components/shop/send-back'
import { OrderHeading } from '@/components/shop/shop-order'
import { useSeesEveryPiece } from '@/components/shop/shown-piece'
import { WrongTaps } from '@/components/shop/wrong-taps'
import { FinishPicture } from '@/components/orders/finish-picture'
import { mainButton, plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { ShownOrder } from '@/components/ui/shown-order'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiFetch } from '@/lib/api'
import { useAuthStore, useRight } from '@/lib/auth-store'
import { asideText, tagText } from '@/lib/pieces'
import { rest, useRest } from '@/lib/rest'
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
  /** As soon as the list is there, and how many are in it. A message can be about one of these pieces. */
  onLoaded?: (count: number) => void
}

/** Pieces that go their own way: they wait for an answer, are done again, or follow after the parcel. */
export function SinglePieces({ only, title, empty, onChanged, onLoaded }: SinglePiecesProps) {
  const finishes = useRight('FINISH_PIECE')
  const packs = useRight('PACK')
  const leads = useRight('LEAD_SHOP')
  const myId = useAuthStore((state) => state.user?.id)
  const me = useAuthStore((state) => state.user?.fullName)
  const [singles, setSingles] = useState<SinglePiece[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [choosing, setChoosing] = useState<SinglePiece | null>(null)
  const [open, setOpen] = useState<TaggedPieceResponse | null>(null)
  const [missing, setMissing] = useState<SinglePiece | null>(null)
  const [room, setRoom] = useState(0)
  const [bad, setBad] = useState<{ order: ShopOrder; pieceId: string } | null>(null)
  const { busy: isWorking, run } = useAction()
  const busy = useRest(isWorking)
  const opensThem = useSeesEveryPiece()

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
  useRefresh(load, 20, !choosing && !open && !bad && !missing)

  const count = singles?.length
  useEffect(() => {
    if (count !== undefined) onLoaded?.(count)
  }, [count, onLoaded])

  if (!singles) return error ? <LoadError text={error} onRetry={load} /> : empty ? <TableSkeleton rows={3} /> : null
  const all = singles.filter((one) => only !== 'final_check' || isAtThePacker(one) || isToKeep(one))
  const refresh = async () => {
    await load()
    onChanged?.()
  }
  // Also when the list is empty: the last one can have been the wrong tap
  const wrongTaps = finishes && only !== 'final_check' ? <WrongTaps kind="done" fresh={singles} room={room} onDone={refresh} /> : null
  // Who may open every piece sees it in its window already
  const lit = only === 'ironing' && !opensThem ? <ShownOrder by="piece" list={singles} /> : null
  if (all.length === 0 && !empty)
    return (
      <>
        {lit}
        {wrongTaps}
      </>
    )
  const shown = all.filter((one) => !isToKeep(one))
  const kept = [...new Set(all.filter(isToKeep).map((one) => one.order.orderId))].map((id) => all.filter((one) => isToKeep(one) && one.order.orderId === id))

  /** The cleaning belongs to the washer and the stain expert, the ironing to its ironer. The shift lead helps everywhere. */
  const mayFinish = (piece: SinglePiece['piece']) => piece.mark !== 'again_ironing' || leads || piece.ironerId === myId

  function change(path: string, body: Record<string, unknown> | null, done: string) {
    void run(async () => {
      try {
        await apiFetch(path, { method: 'POST', body })
      } finally {
        setChoosing(null)
        await load()
        onChanged?.()
        rest()
      }
    }, done)
  }

  function finish(single: SinglePiece, ironerId?: string) {
    if (single.chooseIroner && !ironerId) return setChoosing(single)
    setRoom(document.querySelector<HTMLElement>(`[data-piece="${single.piece.id}"]`)?.offsetHeight ?? 0)
    change(`/shop/pieces/${single.piece.id}/done`, { from: single.piece.mark, ironerId }, single.piece.mark === 'again_cleaning' ? 'Cleaned' : 'Ironed. It goes to the packer')
  }

  return (
    <section aria-label={title} className="mb-6">
      <h2 className="heading mb-3">
        {title}
        {all.length ? `, ${all.length}` : ''}
      </h2>
      {lit}
      {wrongTaps}
      {all.length === 0 ? <p className="card p-5 font-bold">{empty}</p> : null}
      <ul className="space-y-5">
        {shown.map((single) => {
          const { piece, order } = single
          const name = `${piece.tag ? `Tag ${piece.tag}, ` : ''}${single.clothing}, ${order.orderNumber}`
          return (
            <li key={piece.id} data-order={order.orderId} data-piece={piece.id} className="card border-2 border-warn/40 p-5">
              <OrderHeading order={order} />
              <p className="mt-2 text-lg">
                {piece.tag ? <strong className="text-2xl">Tag {piece.tag} </strong> : null}
                <strong>{single.clothing}</strong>, {single.service} <FinishPicture finish={single.finish} />
              </p>
              <p className="font-bold text-warn">
                {`This piece ${isAtThePacker(single) ? 'is at the final check and comes after the parcel' : asideText(piece, me)}.`}
              </p>
              <PieceSigns piece={piece} big />
              {only === 'ironing' && piece.sentBack && piece.sentBack.paid !== null ? (
                <p>{piece.sentBack.paid ? 'Your ironing before counts for the pay. This one counts too, when the packer accepts it.' : 'Your ironing before is not paid. This one is, when the packer accepts it.'}</p>
              ) : null}
              {piece.mark === 'waiting' ? <QuestionText piece={piece} /> : null}
              {finishes && !mayFinish(piece) ? <p className="font-bold">{piece.ironer ? `${piece.ironer} irons it and says when it is done.` : 'It waits for the shift lead, who chooses the ironer.'}</p> : null}
              <div className="mt-4 flex flex-wrap gap-3">
                {finishes && mayFinish(piece) && (piece.mark === 'again_cleaning' || piece.mark === 'again_ironing') ? (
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
                  <button type="button" className={plainButton} disabled={busy} aria-label={`Send it back: ${name}`} onClick={() => void run(async () => setBad({ order: await apiFetch<ShopOrder>(`/shop/orders/${order.orderId}`), pieceId: piece.id }))}>
                    Send it back
                  </button>
                ) : null}
                {(only === 'ironing' || only === 'cleaning') && (piece.mark === 'again_cleaning' || piece.mark === 'again_ironing') ? (
                  <button type="button" className={plainButton} disabled={busy} aria-label={`It is missing: ${name}`} onClick={() => setMissing(single)}>
                    It is missing
                  </button>
                ) : null}
                {piece.tag ? (
                  <button type="button" className={plainButton} disabled={busy} aria-label={`Photos and notes: ${name}`} onClick={() => void run(async () => setOpen(await apiFetch<TaggedPieceResponse>(`/shop/tags/${piece.tag}`)))}>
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
      {missing ? <MissingDialog orderNumber={missing.order.orderNumber} pieces={[{ id: missing.piece.id, tag: missing.piece.tag, clothing: missing.clothing, service: missing.service }]} onDone={refresh} onClose={() => setMissing(null)} /> : null}
      {open ? <PieceDialog order={open.order} pieceId={open.pieceId} onChanged={() => void load()} onClose={() => setOpen(null)} /> : null}
      {bad ? <SendBack order={bad.order} pieceId={bad.pieceId} onDone={refresh} onClose={() => setBad(null)} /> : null}
    </section>
  )
}
