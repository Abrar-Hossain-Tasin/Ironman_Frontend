'use client'

import { useCallback, useEffect, useState } from 'react'
import { OpenBag } from '@/components/shop/open-bag'
import { here, OrderHeading, ShopLines } from '@/components/shop/shop-order'
import { mainButton, plainButton } from '@/components/ui/form'
import { Modal } from '@/components/ui/modal'
import { TableSkeleton } from '@/components/ui/skeleton'
import { PartBadge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { momentText } from '@/lib/days'
import { partNames, partSteps, pieces } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { cn } from '@/lib/utils'
import type { BoardResponse, Ironer, PartStep, ShopOrder, ShopPart } from '@/types'

const steps: PartStep[] = ['waiting', 'sorted', 'cleaning', 'ironing', 'final_check']
const nextWords: Partial<Record<PartStep, string>> = { cleaning: 'To cleaning', ironing: 'To ironing', final_check: 'To the final check' }

type Row = { order: ShopOrder; part: ShopPart }

/** Every order in the shop, and what has to leave first stands on top. One tap moves an order or its dry cleaning. */
export function Board() {
  const [board, setBoard] = useState<BoardResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [only, setOnly] = useState<PartStep | 'late' | null>(null)
  const [opening, setOpening] = useState<ShopOrder | null>(null)
  const [choosing, setChoosing] = useState<Row | null>(null)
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
  useRefresh(load, 20, !opening && !choosing)

  if (!board) return error ? <p className="font-semibold text-ironman-red">{error}</p> : <TableSkeleton rows={5} />

  // A bag is one thing until it is opened. A part that is ready waits at the packer's
  const rows: Row[] = board.orders.flatMap((order) =>
    order.status === 'in_shop' ? [{ order, part: { ...order.parts[0], lines: order.parts.flatMap((part) => part.lines) } }] : order.parts.filter((part) => part.step !== 'ready').map((part) => ({ order, part }))
  )
  const shown = rows.filter((row) => !only || (only === 'late' ? row.order.late : row.part.step === only))
  const late = rows.filter((row) => row.order.late).length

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
            <PartCard row={row} busy={busy} onOpen={() => setOpening(row.order)} onNext={() => (row.part.next === 'ironing' ? setChoosing(row) : move(row, 'next'))} onBack={() => move(row, 'back')} onIroner={() => setChoosing(row)} />
          </li>
        ))}
      </ul>

      {opening ? <OpenBag order={opening} onOpened={() => void load()} onClose={() => setOpening(null)} /> : null}
      {choosing ? (
        <ChooseIroner ironers={board.ironers} now={choosing.part.step === 'ironing' ? choosing.part.ironerId : null} busy={busy} onClose={() => setChoosing(null)} onChoose={(id) => (choosing.part.step === 'ironing' ? changeIroner(choosing, id) : move(choosing, 'next', id))} />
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

type PartCardProps = { row: Row; busy: boolean; onOpen: () => void; onNext: () => void; onBack: () => void; onIroner: () => void }

function PartCard({ row: { order, part }, busy, onOpen, onNext, onBack, onIroner }: PartCardProps) {
  const isClosed = part.step === 'waiting'
  const all = part.lines.flatMap(here)
  const name = `${order.orderNumber}${order.parts.length > 1 && !isClosed ? `, ${partNames[part.kind]}` : ''}`
  return (
    <article className={cn('rounded-lg border bg-white p-4 shadow-soft', order.late ? 'border-ironman-red' : 'border-ironman-navy-100')} aria-label={name}>
      <OrderHeading order={order}>
        <PartBadge step={part.step} />
      </OrderHeading>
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
      {part.waiting ? <p className="mt-2 font-semibold text-yellow-800">The office asks the customer about a piece that was too much. It goes on after that.</p> : null}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {isClosed ? (
          <button type="button" className={mainButton} aria-label={`Open bag ${order.bagNumber}`} onClick={onOpen}>
            Open bag {order.bagNumber}
          </button>
        ) : null}
        {part.next && nextWords[part.next] ? (
          <button type="button" className={mainButton} disabled={busy} aria-label={`${nextWords[part.next]}: ${name}`} onClick={onNext}>
            {nextWords[part.next]}
          </button>
        ) : null}
        {part.step === 'ironing' ? (
          <button type="button" className={plainButton} disabled={busy} aria-label={`Another ironer: ${name}`} onClick={onIroner}>
            Another ironer
          </button>
        ) : null}
        {part.before && part.before !== 'waiting' ? (
          <button type="button" className="tap-target focus-ring rounded px-3 text-sm font-semibold text-gray-600" disabled={busy} aria-label={`Back to ${partSteps[part.before].label}: ${name}`} onClick={onBack}>
            Back to {partSteps[part.before].label.toLowerCase()}
          </button>
        ) : null}
      </div>
    </article>
  )
}

type ChooseIronerProps = { ironers: Ironer[]; now: string | null; busy: boolean; onChoose: (id: string) => void; onClose: () => void }

/** The one with the fewest pieces stands first. */
function ChooseIroner({ ironers, now, busy, onChoose, onClose }: ChooseIronerProps) {
  const others = ironers.filter((ironer) => ironer.id !== now).sort((one, other) => one.pieces - other.pieces)
  return (
    <Modal title="Who irons it?" onClose={onClose}>
      {others.length === 0 ? <p className="text-gray-700">There is no {now ? 'other ' : ''}ironer with an account that is switched on.</p> : null}
      <ul className="space-y-2">
        {others.map((ironer) => (
          <li key={ironer.id}>
            <button type="button" disabled={busy} onClick={() => onChoose(ironer.id)} className="focus-ring flex min-h-14 w-full items-center justify-between rounded-lg border-2 border-ironman-navy-100 px-4 text-left text-lg font-bold text-ironman-navy disabled:opacity-60">
              {ironer.name}
              <span className="text-sm font-normal text-gray-600">{ironer.pieces ? `has ${pieces(ironer.pieces)}` : 'has nothing now'}</span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  )
}
