'use client'

import { useCallback, useEffect, useState } from 'react'
import { ChooseIroner } from '@/components/shop/choose-ironer'
import { CountFinished } from '@/components/shop/count-finished'
import { StopNote } from '@/components/shop/stop-note'
import { OpenBag } from '@/components/shop/open-bag'
import { PieceButtons } from '@/components/shop/piece-buttons'
import { OrderHeading, ShopLines } from '@/components/shop/shop-order'
import { mainButton, plainButton } from '@/components/ui/form'
import { Modal } from '@/components/ui/modal'
import { TableSkeleton } from '@/components/ui/skeleton'
import { PartBadge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { momentText } from '@/lib/days'
import { partNames, partSteps, pieces } from '@/lib/orders'
import { here, together } from '@/lib/pieces'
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
  useRefresh(load, 20, !opening && !counting && !choosing && !looking)

  if (!board) return error ? <p className="font-semibold text-ironman-red">{error}</p> : <TableSkeleton rows={5} />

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
        await load()
      }
    })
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
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Show">
        <Chip label={`All ${rows.length}`} active={!only} onClick={() => setOnly(null)} />
        {late > 0 || only === 'late' ? <Chip label={`Late ${late}`} active={only === 'late'} onClick={() => setOnly(only === 'late' ? null : 'late')} /> : null}
        {steps.map((step) => {
          const count = rows.filter((row) => row.part.step === step).length
          return <Chip key={step} label={`${step === 'waiting' ? 'Open the bag' : partSteps[step].label} ${count}`} active={only === step} onClick={() => setOnly(only === step ? null : step)} />
        })}
      </div>
      {shown.length === 0 ? <p className="rounded-lg bg-white p-5 font-semibold text-ironman-navy shadow-soft">Nothing here.</p> : null}
      <ul className="space-y-3">
        {shown.map((row) => (
          <li key={row.part.id}>
            <PartCard row={row} busy={busy} onOpen={() => setOpening(row.order)} onCount={() => setCounting(row.order)} onNext={() => (row.part.next === 'ironing' ? setChoosing(row) : move(row, 'next'))} onBack={() => move(row, 'back')} onIroner={() => setChoosing(row)} onPieces={() => setLooking(row.part.id)} />
          </li>
        ))}
      </ul>

      {opening ? <OpenBag order={opening} onOpened={() => void load()} onClose={() => setOpening(null)} /> : null}
      {counting ? <CountFinished order={counting} onCounted={() => (setCounting(null), void load())} onClose={() => setCounting(null)} /> : null}
      {choosing ? (
        <ChooseIroner now={choosing.part.step === 'ironing' ? choosing.part.ironerId : null} busy={busy} onClose={() => setChoosing(null)} onChoose={(id) => (choosing.part.step === 'ironing' ? changeIroner(choosing, id) : move(choosing, 'next', id))} />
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
    <button type="button" aria-pressed={active} onClick={onClick} className={cn('tap-target focus-ring rounded-full border px-4 text-sm font-semibold', active ? 'border-ironman-navy bg-ironman-navy text-white' : 'border-ironman-navy-100 bg-white text-ironman-navy')}>
      {label}
    </button>
  )
}

type PartCardProps = { row: Row; busy: boolean; onOpen: () => void; onCount: () => void; onNext: () => void; onBack: () => void; onIroner: () => void; onPieces: () => void }

function PartCard({ row: { order, part }, busy, onOpen, onCount, onNext, onBack, onIroner, onPieces }: PartCardProps) {
  const isClosed = part.step === 'waiting'
  const isHeld = order.stopped === 'count' || order.stopped === 'wait'
  const all = part.lines.flatMap(together)
  const withoutPhoto = part.step === 'sorted' ? part.lines.flatMap(here).filter((piece) => piece.needsPhoto).length : 0
  const name = `${order.orderNumber}${order.parts.length > 1 && !isClosed ? `, ${partNames[part.kind]}` : ''}`
  return (
    <article className={cn('rounded-lg border bg-white p-4 shadow-soft', order.late ? 'border-ironman-red' : 'border-ironman-navy-100')} aria-label={name}>
      <OrderHeading order={order}>
        <PartBadge step={part.step} />
      </OrderHeading>
      <StopNote order={order} />
      {order.parts.length > 1 && !isClosed ? <p className="mt-1 font-bold text-ironman-navy">{partNames[part.kind]}</p> : null}
      <div className="mt-3">
        <ShopLines lines={part.lines} />
      </div>
      {order.specialInstructions ? <p className="mt-2 rounded-lg bg-yellow-50 px-3 py-2 text-sm text-gray-700">“{order.specialInstructions}”</p> : null}
      <p className="mt-2 text-sm text-gray-600">
        {part.step === 'ironing' ? `With ${part.ironer} since ` : 'Since '}
        {momentText(part.since)}
        {part.step === 'final_check' ? `. ${all.filter((piece) => piece.arrived).length} of ${pieces(all.length)} are at the packer` : ''}
      </p>
      {part.washedAt ? <p className="mt-2 font-semibold text-emerald-700">Washed {momentText(part.washedAt)}. Now choose who irons it.</p> : null}
      {part.waiting && !part.next && part.step !== 'final_check' ? <p className="mt-2 font-semibold text-yellow-800">Nothing to do until the customer has answered.</p> : null}
      {withoutPhoto ? <p className="mt-2 font-semibold text-yellow-800">{pieces(withoutPhoto)} without a photo. After the work begins it is too late for one.</p> : null}
      <div className="mt-3 flex flex-wrap items-center gap-2">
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
          <button type="button" className="tap-target focus-ring rounded px-3 text-sm font-semibold text-gray-600" disabled={busy} aria-label={`Back to ${partSteps[part.before].label}: ${name}`} onClick={onBack}>
            Back to {partSteps[part.before].label.toLowerCase()}
          </button>
        ) : null}
      </div>
    </article>
  )
}
