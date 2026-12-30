'use client'

import { useCallback, useEffect, useState } from 'react'
import { ChooseIroner } from '@/components/shop/choose-ironer'
import { CountFinished } from '@/components/shop/count-finished'
import { NoPhoto } from '@/components/shop/no-photo'
import { StopNote } from '@/components/shop/stop-note'
import { OpenBag } from '@/components/shop/open-bag'
import { PieceButtons } from '@/components/shop/piece-buttons'
import { OrderHeading, ShopLines } from '@/components/shop/shop-order'
import { WrongTaps } from '@/components/shop/wrong-taps'
import { inputStyle, mainButton, plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { Modal } from '@/components/ui/modal'
import { ShownOrder } from '@/components/ui/shown-order'
import { TableSkeleton } from '@/components/ui/skeleton'
import { PartBadge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { momentText } from '@/lib/days'
import { partNames, partSteps, pieces } from '@/lib/orders'
import { here, pieceName, withoutPhoto } from '@/lib/pieces'
import { rest, useRest } from '@/lib/rest'
import { useAction } from '@/lib/use-action'
import { useKeptFilter } from '@/lib/use-kept-filter'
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
  // It stays when somebody looks at another page of the shop and comes back
  const [{ show }, setFilter] = useKeptFilter({ show: '' })
  const only = (show || null) as PartStep | 'late' | null
  const [moved, setMoved] = useState<{ partId: string; orderNumber: string } | null>(null)
  const setOnly = (next: typeof only) => (setMoved(null), setFilter({ show: next ?? '' }))
  const [opening, setOpening] = useState<ShopOrder | null>(null)
  const [counting, setCounting] = useState<ShopOrder | null>(null)
  const [choosing, setChoosing] = useState<Row | null>(null)
  const [looking, setLooking] = useState<string | null>(null)
  const [asking, setAsking] = useState<Row | null>(null)
  const [backing, setBacking] = useState<Row | null>(null)
  const { busy: isWorking, run } = useAction()
  const busy = useRest(isWorking)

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
  // With one ironer there is nobody to change to
  const others = (row: Row) => board.ironers.some((ironer) => ironer.id !== row.part.ironerId)
  const shown = rows.filter((row) => !only || (only === 'late' ? row.order.late : row.part.step === only))
  const late = rows.filter((row) => row.order.late).length
  const landed = moved && rows.find((row) => row.part.id === moved.partId)
  const looked = rows.find((row) => row.part.id === looking)
  const filters: { key: typeof only; label: string }[] = [
    { key: null, label: `All ${rows.length}` },
    ...(late > 0 || only === 'late' ? [{ key: 'late' as const, label: `Late ${late}` }] : []),
    ...steps.map((step) => ({ key: step, label: `${step === 'waiting' ? 'Open the bag' : partSteps[step].label} ${rows.filter((row) => row.part.step === step).length}` }))
  ]

  function move(row: Row, way: 'next' | 'back', ironerId?: string) {
    void run(async () => {
      try {
        await apiFetch(`/shop/parts/${row.part.id}/${way}`, { method: 'POST', body: { from: row.part.step, ironerId } })
        setMoved({ partId: row.part.id, orderNumber: row.order.orderNumber })
      } finally {
        setChoosing(null)
        setAsking(null)
        setBacking(null)
        await load()
        rest()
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
      {/* On a phone one line, so that the work is on the first screen */}
      <select aria-label="Show" className={cn(inputStyle, '!mt-0 mb-5 font-bold sm:hidden')} value={only ?? ''} onChange={(event) => setOnly(filters.find((one) => one.key === event.target.value)?.key ?? null)}>
        {filters.map(({ key, label }) => (
          <option key={key} value={key ?? ''}>
            {label}
          </option>
        ))}
      </select>
      <div className="mb-5 hidden flex-wrap gap-2.5 sm:flex" role="group" aria-label="Show">
        {filters.map(({ key, label }) => (
          <Chip key={key} label={label} active={only === key} onClick={() => setOnly(only === key ? null : key)} />
        ))}
      </div>
      <ShownOrder list={board} />
      <WrongTaps kind="opened" fresh={board} onDone={load} />
      {moved && landed ? (
        // In sight wherever the card was, because the order jumps to another place or leaves the list
        <div role="status" className="note-good sticky top-[calc(env(safe-area-inset-top)+0.75rem)] z-20 mb-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 shadow-over">
          <p className="min-w-0 flex-1 basis-40 font-bold">
            {moved.orderNumber.slice(-4)} → <span>{partSteps[landed.part.step].label}</span>
            {landed.part.step === 'ironing' && landed.part.ironer ? <span>: {landed.part.ironer}</span> : null}
          </p>
          <span className="flex flex-wrap gap-x-3">
            {shown.includes(landed) ? null : (
              <button type="button" className="btn-text" onClick={() => setOnly(landed.part.step)}>
                Show it
              </button>
            )}
            {landed.part.before && landed.part.before !== 'waiting' && !landed.order.stopped ? (
              <button type="button" className="btn-text" disabled={busy} onClick={() => setBacking(landed)}>
                One step back
              </button>
            ) : null}
            <button type="button" className="btn-text" onClick={() => setMoved(null)}>
              OK
            </button>
          </span>
        </div>
      ) : null}
      {shown.length === 0 ? <p className="card p-5 font-bold">Nothing here.</p> : null}
      <ul className="grid items-start gap-5 lg:grid-cols-2 2xl:grid-cols-3">
        {shown.map((row) => (
          <li key={row.part.id} className="min-w-0">
            <PartCard row={row} busy={busy} hasOthers={others(row)} onOpen={() => setOpening(row.order)} onCount={() => setCounting(row.order)} onNext={() => goOn(row)} onBack={() => setBacking(row)} onIroner={() => setChoosing(row)} onPieces={() => setLooking(row.part.id)} />
          </li>
        ))}
      </ul>

      {opening ? <OpenBag order={opening} onOpened={() => (setMoved({ partId: opening.parts[0].id, orderNumber: opening.orderNumber }), void load())} onClose={() => setOpening(null)} /> : null}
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

type PartCardProps = { row: Row; busy: boolean; hasOthers: boolean; onOpen: () => void; onCount: () => void; onNext: () => void; onBack: () => void; onIroner: () => void; onPieces: () => void }

function PartCard({ row: { order, part }, busy, hasOthers, onOpen, onCount, onNext, onBack, onIroner, onPieces }: PartCardProps) {
  const isClosed = part.step === 'waiting'
  const isHeld = order.stopped === 'count' || order.stopped === 'wait'
  const all = part.lines.flatMap(here).filter((piece) => !piece.later)
  const next = part.next === 'cleaning' && part.kind === 'dry_cleaning' ? 'Start dry cleaning' : part.next && nextWords[part.next]
  const cameBack = part.lines.flatMap((line) => here(line).map((piece, index) => ({ piece, name: `${pieceName(piece, index)}, ${line.clothing}` }))).filter(({ piece }) => piece.sentBack && !piece.arrived)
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
      {cameBack.map(({ piece, name: which }) => (
        <p key={piece.id} className="note-bad mt-2 font-bold">
          <span className="block">{which}: came back from the final check</span>
          <span className="block">“{piece.sentBack?.reason}”</span>
          <span className="block text-sm">{`${piece.sentBack?.by}, ${momentText(piece.sentBack?.at ?? part.since)}`}</span>
          <span className="block">{piece.mark === 'again_ironing' && piece.ironer ? `Now with ${piece.ironer}` : piece.mark === 'again_cleaning' ? 'Now in the cleaning' : piece.mark === 'waiting' ? 'Waits for the customer' : 'Now with the packer'}</span>
        </p>
      ))}
      {part.washedAt ? <p className="mt-2 font-bold text-good">{part.kind === 'laundry' ? 'Washed' : 'Cleaned'} {momentText(part.washedAt)}. Now choose who irons it.</p> : null}
      {part.waiting && !part.next && part.step !== 'final_check' ? <p className="mt-2 font-bold text-warn">Nothing to do until the customer has answered.</p> : null}
      {noPhoto ? <p className="mt-2 font-bold text-warn">{pieces(noPhoto)} without a photo. After the work begins it is too late for one.</p> : null}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {isHeld && !isClosed ? (
          <button type="button" className={order.stopped === 'count' ? mainButton : plainButton} aria-label={`${order.stopped === 'count' ? 'Count what is finished' : 'Count again'}: ${order.orderNumber}`} onClick={onCount}>
            {order.stopped === 'count' ? 'Count what is finished' : 'Count again'}
          </button>
        ) : null}
        {isClosed && !isHeld ? (
          <button type="button" className={mainButton} aria-label={`Open bag ${order.bagNumber}`} onClick={onOpen}>
            Open bag {order.bagNumber}
          </button>
        ) : null}
        {next && !isHeld ? (
          <button type="button" className={mainButton} disabled={busy} aria-label={`${next}: ${name}`} onClick={onNext}>
            {next}
          </button>
        ) : null}
        {isClosed ? null : (
          <button type="button" className={plainButton} aria-label={`Pieces: ${name}`} onClick={onPieces}>
            Pieces
          </button>
        )}
        {part.step === 'ironing' && !isHeld && hasOthers ? (
          <button type="button" className={plainButton} disabled={busy} aria-label={`Another ironer: ${name}`} onClick={onIroner}>
            Another ironer
          </button>
        ) : null}
        {part.before && part.before !== 'waiting' && !order.stopped ? (
          <button type="button" className="btn-text" disabled={busy} aria-label={`One step back: ${name}`} onClick={onBack}>
            One step back
          </button>
        ) : null}
      </div>
    </article>
  )
}
