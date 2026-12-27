'use client'

import { useCallback, useEffect, useState } from 'react'
import { ChooseIroner } from '@/components/shop/choose-ironer'
import { CountFinished } from '@/components/shop/count-finished'
import { NoPhoto } from '@/components/shop/no-photo'
import { StopNote } from '@/components/shop/stop-note'
import { OpenBag } from '@/components/shop/open-bag'
import { PieceButtons } from '@/components/shop/piece-buttons'
import { OrderHeading, ShopLines } from '@/components/shop/shop-order'
import { mainButton, plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { Modal } from '@/components/ui/modal'
import { ShownOrder } from '@/components/ui/shown-order'
import { TableSkeleton } from '@/components/ui/skeleton'
import { PartBadge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { momentText } from '@/lib/days'
import { partNames, partSteps, pieces } from '@/lib/orders'
import { here, withoutPhoto } from '@/lib/pieces'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { cn } from '@/lib/utils'
import type { BoardResponse, PartStep, ShopOrder, ShopPart } from '@/types'

const steps: PartStep[] = ['waiting', 'sorted', 'cleaning', 'ironing', 'final_check']
const nextWords: Partial<Record<PartStep, string>> = { cleaning: 'To cleaning', ironing: 'To ironing', final_check: 'To the final check' }

type Row = { order: ShopOrder; part: ShopPart }

/** Every order in the shop, and what has to leave first stands on top. One tap moves an order or its dry cleaning. */
export function Board() {
  const [board, setBoard] = useState<BoardResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [only, setOnly] = useState<PartStep | 'late' | null>(null)
  const [opening, setOpening] = useState<ShopOrder | null>(null)
  const [counting, setCounting] = useState<ShopOrder | null>(null)
  const [choosing, setChoosing] = useState<Row | null>(null)
  const [looking, setLooking] = useState<string | null>(null)
  const [asking, setAsking] = useState<Row | null>(null)
  const [backing, setBacking] = useState<Row | null>(null)
  const { busy, run } = useAction()

  const load = useCallback(async () => {
    try {
      setBoard(await apiFetch<BoardResponse>('/shop/board'))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The board could not be loaded.')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 20, !opening && !counting && !choosing && !looking && !asking && !backing)

  if (!board) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={5} />

  // A bag is one thing until it is opened. A part that is ready waits at the packer's
  const rows: Row[] = board.orders.flatMap((order) =>
    order.status === 'in_shop' ? [{ order, part: { ...order.parts[0], lines: order.parts.flatMap((part) => part.lines) } }] : order.parts.filter((part) => part.step !== 'ready').map((part) => ({ order, part }))
  )
  const shown = rows.filter((row) => !only || (only === 'late' ? row.order.late : row.part.step === only))
  const late = rows.filter((row) => row.order.late).length
  const looked = rows.find((row) => row.part.id === looking)

  function move(row: Row, way: 'next' | 'back', ironerId?: string) {
    void run(async () => {
      try {
        await apiFetch(`/shop/parts/${row.part.id}/${way}`, { method: 'POST', body: { from: row.part.step, ironerId } })
      } finally {
        setChoosing(null)
        setAsking(null)
        setBacking(null)
        await load()
      }
    })
  }

  function goOn(row: Row) {
    if (row.part.step === 'sorted' && withoutPhoto(row.part).length && !asking) return setAsking(row)
    setAsking(null)
    if (row.part.next === 'ironing') setChoosing(row)
    else move(row, 'next')
  }

  function changeIroner(row: Row, ironerId: string) {
    void run(async () => {
      await apiFetch(`/shop/parts/${row.part.id}/ironer`, { method: 'PUT', body: { ironerId } })
      setChoosing(null)
      await load()
    })
  }

  return (
    <section aria-label="Board">
      <div className="mb-5 flex flex-wrap gap-2.5" role="group" aria-label="Show">
        <Chip label={`All ${rows.length}`} active={!only} onClick={() => setOnly(null)} />
        {late > 0 || only === 'late' ? <Chip label={`Late ${late}`} active={only === 'late'} onClick={() => setOnly(only === 'late' ? null : 'late')} /> : null}
        {steps.map((step) => {
          const count = rows.filter((row) => row.part.step === step).length
          return <Chip key={step} label={`${step === 'waiting' ? 'Open the bag' : partSteps[step].label} ${count}`} active={only === step} onClick={() => setOnly(only === step ? null : step)} />
        })}
      </div>
      <ShownOrder list={board} />
      {shown.length === 0 ? <p className="card p-5 font-bold">Nothing here.</p> : null}
      <ul className="space-y-5">
        {shown.map((row) => (
          <li key={row.part.id}>
            <PartCard row={row} busy={busy} onOpen={() => setOpening(row.order)} onCount={() => setCounting(row.order)} onNext={() => goOn(row)} onBack={() => setBacking(row)} onIroner={() => setChoosing(row)} onPieces={() => setLooking(row.part.id)} />
          </li>
        ))}
      </ul>

      {opening ? <OpenBag order={opening} onOpened={() => void load()} onClose={() => setOpening(null)} /> : null}
      {counting ? <CountFinished order={counting} onCounted={() => (setCounting(null), void load())} onClose={() => setCounting(null)} /> : null}
      {choosing ? (
        <ChooseIroner now={choosing.part.step === 'ironing' ? choosing.part.ironerId : null} busy={busy} onClose={() => setChoosing(null)} onChoose={(id) => (choosing.part.step === 'ironing' ? changeIroner(choosing, id) : move(choosing, 'next', id))} />
      ) : null}
      {asking ? <NoPhoto part={asking.part} busy={busy} go="Go on without photos" onGo={() => goOn(asking)} onClose={() => setAsking(null)} /> : null}
      {backing?.part.before ? (
        <Modal title={`${backing.order.orderNumber.slice(-4)}: one step back?`} onClose={() => setBacking(null)}>
          <p>
            <span className="block text-xl font-bold">
              <span>{partSteps[backing.part.step].label}</span> → <span>{partSteps[backing.part.before].label}</span>
            </span>
            <span>After this, the work has to be done and tapped again.</span>
          </p>
          <div className="mt-5 flex flex-wrap justify-end gap-3">
            <button type="button" className={plainButton} onClick={() => setBacking(null)}>
              No, leave it
            </button>
            <button type="button" className={mainButton} disabled={busy} onClick={() => move(backing, 'back')}>
              Yes, back
            </button>
          </div>
        </Modal>
      ) : null}
      {looked ? (
        <Modal title={`Pieces of ${looked.order.orderNumber.slice(-4)}`} onClose={() => setLooking(null)}>
          <PieceButtons order={looked.order} part={looked.part} onChanged={() => void load()} />
        </Modal>
      ) : null}
    </section>
  )
}

function Chip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className="btn-plain rounded-full px-4">
      {label}
    </button>
  )
}

type PartCardProps = { row: Row; busy: boolean; onOpen: () => void; onCount: () => void; onNext: () => void; onBack: () => void; onIroner: () => void; onPieces: () => void }

function PartCard({ row: { order, part }, busy, onOpen, onCount, onNext, onBack, onIroner, onPieces }: PartCardProps) {
  const isClosed = part.step === 'waiting'
  const isHeld = order.stopped === 'count' || order.stopped === 'wait'
  const all = part.lines.flatMap(here).filter((piece) => !piece.later)
  const noPhoto = part.step === 'sorted' ? withoutPhoto(part).length : 0
  const name = `${order.orderNumber}${order.parts.length > 1 && !isClosed ? `, ${partNames[part.kind]}` : ''}`
  return (
    <article data-order={order.orderId} className={cn('card p-5', order.late && 'border-2 border-alarm')} aria-label={name}>
      <OrderHeading order={order}>
        <PartBadge step={part.step} />
      </OrderHeading>
      <StopNote order={order} />
      {order.parts.length > 1 && !isClosed ? <p className="mt-1 font-bold">{partNames[part.kind]}</p> : null}
      <div className="mt-3">
        <ShopLines lines={part.lines} />
      </div>
      {order.specialInstructions ? <p className="note-warn mt-2 text-sm">“{order.specialInstructions}”</p> : null}
      <p className="mt-2 text-sm text-muted">
        {part.step === 'ironing' ? `With ${part.ironer} since ` : 'Since '}
        {momentText(part.since)}
        {part.step === 'final_check' ? `. ${all.filter((piece) => piece.arrived).length} of ${pieces(all.length)} are at the packer` : ''}
      </p>
      {part.washedAt ? <p className="mt-2 font-bold text-good">Washed {momentText(part.washedAt)}. Now choose who irons it.</p> : null}
      {part.waiting && !part.next && part.step !== 'final_check' ? <p className="mt-2 font-bold text-warn">Nothing to do until the customer has answered.</p> : null}
      {noPhoto ? <p className="mt-2 font-bold text-warn">{pieces(noPhoto)} without a photo. After the work begins it is too late for one.</p> : null}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {isHeld && !isClosed ? (
          <button type="button" className={order.stopped === 'count' ? mainButton : plainButton} aria-label={`Count what is finished: ${order.orderNumber}`} onClick={onCount}>
            {order.stopped === 'count' ? 'Count what is finished' : 'Count again'}
          </button>
        ) : null}
        {isClosed && !isHeld ? (
          <button type="button" className={mainButton} aria-label={`Open bag ${order.bagNumber}`} onClick={onOpen}>
            Open bag {order.bagNumber}
          </button>
        ) : null}
        {part.next && nextWords[part.next] && !isHeld ? (
          <button type="button" className={mainButton} disabled={busy} aria-label={`${nextWords[part.next]}: ${name}`} onClick={onNext}>
            {nextWords[part.next]}
          </button>
        ) : null}
        {isClosed ? null : (
          <button type="button" className={plainButton} aria-label={`Pieces: ${name}`} onClick={onPieces}>
            Pieces
          </button>
        )}
        {part.step === 'ironing' && !isHeld ? (
          <button type="button" className={plainButton} disabled={busy} aria-label={`Another ironer: ${name}`} onClick={onIroner}>
            Another ironer
          </button>
        ) : null}
        {part.before && part.before !== 'waiting' && !order.stopped ? (
          <button type="button" className="btn-text" disabled={busy} aria-label={`Back to ${partSteps[part.before].label}: ${name}`} onClick={onBack}>
            Back to {partSteps[part.before].label.toLowerCase()}
          </button>
        ) : null}
      </div>
    </article>
  )
}
