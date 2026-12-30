'use client'

import { Fragment, useRef, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { finishNames, FinishPicture } from '@/components/orders/finish-picture'
import { ClothIcon } from '@/components/ui/cloth-icon'
import { inputStyle, plainButton } from '@/components/ui/form'
import { isFull } from '@/lib/full'
import { usualFinish } from '@/lib/orders'
import { cn, formatBdt, latinDigits } from '@/lib/utils'
import type { ClothingType, Finish, PricingCell, ServiceCategory } from '@/types'

/** Pieces that get the same treatment. */
export type CartLine = { key: string; clothingTypeId: string; serviceCategoryId: string; quantity: number; finish: Finish; notes: string }

export const MOST_PIECES = 1000

type BookingPiecesProps = {
  clothingTypes: ClothingType[]
  categories: ServiceCategory[]
  pricing: PricingCell[]
  lines: CartLine[]
  onChange: (lines: CartLine[]) => void
}

const newKey = () => Math.random().toString(36).slice(2)


/** Which clothes and what to do with them. Below, single pieces can get a note or a hanger of their own. */
export function BookingPieces({ clothingTypes, categories, pricing, lines, onChange }: BookingPiecesProps) {
  const offered = clothingTypes.filter((clothing) => pricing.some((cell) => cell.clothingTypeId === clothing.id))
  const [shownId, setShownId] = useState(lines[0]?.clothingTypeId)
  const shown = offered.find((clothing) => clothing.id === shownId) ?? offered[0]
  const counters = useRef<HTMLUListElement>(null)
  const isLine = (line: CartLine, cell: PricingCell) => line.clothingTypeId === cell.clothingTypeId && line.serviceCategoryId === cell.serviceCategoryId

  /** The counters of these clothes, and on a phone they come into view. */
  function show(id: string) {
    setShownId(id)
    requestAnimationFrame(() => counters.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
  }

  /** More pieces go to the first line of their kind, fewer are taken from the last ones. */
  function setTotal(cell: PricingCell, total: number) {
    const own = lines.filter((line) => isLine(line, cell))
    let change = total - own.reduce((sum, line) => sum + line.quantity, 0)
    if (!own.length) {
      if (total > 0) {
        onChange([
          ...lines,
          { key: newKey(), clothingTypeId: cell.clothingTypeId, serviceCategoryId: cell.serviceCategoryId, quantity: total, finish: usualFinish(cell.clothingTypeName), notes: '' }
        ])
      }
      return
    }
    const quantities = new Map(own.map((line) => [line.key, line.quantity]))
    if (change > 0) quantities.set(own[0].key, own[0].quantity + change)
    for (const line of [...own].reverse()) {
      const taken = Math.min(line.quantity, Math.max(0, -change))
      if (taken) quantities.set(line.key, line.quantity - taken)
      change += taken
    }
    onChange(lines.map((line) => ({ ...line, quantity: quantities.get(line.key) ?? line.quantity })).filter((line) => line.quantity > 0))
  }

  function changeLine(key: string, change: Partial<CartLine>) {
    return lines.map((line) => (line.key === key ? { ...line, ...change } : line)).filter((line) => line.quantity > 0)
  }

  /** One piece of a line gets a line of its own. */
  function split(line: CartLine) {
    const index = lines.indexOf(line)
    onChange([...lines.slice(0, index), { ...line, quantity: line.quantity - 1 }, { ...line, key: newKey(), quantity: 1, notes: '' }, ...lines.slice(index + 1)])
  }

  const countOf = (own: CartLine[]) => own.reduce((sum, line) => sum + line.quantity, 0)
  const cells = categories.flatMap((category) => pricing.filter((cell) => cell.clothingTypeId === shown?.id && cell.serviceCategoryId === category.id))
  const nameOf = (line: CartLine) => `${clothingTypes.find((one) => one.id === line.clothingTypeId)?.name ?? ''}, ${categories.find((one) => one.id === line.serviceCategoryId)?.name ?? ''}`

  return (
    <div className="space-y-6">
      <div role="group" aria-label="Clothes" className="grid grid-flow-row-dense grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] items-start gap-x-2 gap-y-4 sm:grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))]">
        {offered.map((clothing) => {
          const count = countOf(lines.filter((line) => line.clothingTypeId === clothing.id))
          const isShown = clothing.id === shown?.id
          return (
            <Fragment key={clothing.id}>
              <button type="button" aria-pressed={isShown} onClick={() => show(clothing.id)} className="rounded-lg text-center text-sm font-bold leading-tight">
                <span className={cn('relative mx-auto mb-2 grid h-16 w-16 place-items-center rounded-lg', isShown ? 'border border-ironman-red bg-ironman-tint text-ironman-red shadow-chosen' : 'border border-line bg-surface')}>
                  <ClothIcon name={clothing.name} className="h-7 w-7" />
                  {count ? <span className="absolute -right-2 -top-2 grid h-6 min-w-6 place-items-center rounded-full bg-ironman-red px-1.5 text-xs text-white">{count}</span> : null}
                </span>
                {clothing.name}
              </button>
              {/* Right below the row that was tapped, so nobody has to look for it. The row itself is filled up by the next clothes */}
              {isShown ? (
                <ul ref={counters} aria-label={shown.name} className="card lines col-span-full scroll-mb-32 scroll-mt-24 px-5">
                  {cells.map((cell) => (
                    <li key={cell.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3">
                      <span className="min-w-0 flex-1 basis-24">
                        <span className="block font-bold">{cell.serviceCategoryName}</span>
                        <span className="text-sm text-muted">{formatBdt(cell.price)} each</span>
                      </span>
                      <Counter name={`${shown.name}, ${cell.serviceCategoryName}`} quantity={countOf(lines.filter((line) => isLine(line, cell)))} onChange={(total) => setTotal(cell, total)} />
                      {lines.filter((line) => isLine(line, cell)).length === 1 ? (
                        <span className="basis-full">
                          <FinishChoice line={lines.filter((line) => isLine(line, cell))[0]} name={`${shown.name}, ${cell.serviceCategoryName}`} onChange={(finish) => onChange(lines.map((line) => (isLine(line, cell) ? { ...line, finish } : line)))} />
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </Fragment>
          )
        })}
      </div>

      {lines.length ? (
        <section>
          <h2 className="heading mb-3">Selected clothes</h2>
          <ul className="card lines px-5">
            {lines.map((line) => (
              <ChosenLine key={line.key} line={line} name={nameOf(line)} onChange={(change) => onChange(changeLine(line.key, change))} onSplit={line.quantity > 1 ? () => split(line) : undefined} />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}

type CounterProps = { name: string; quantity: number; onChange: (quantity: number) => void }

/** Plus and minus, and for a hundred towels the number can be typed. "2.5" and "-3" are no number of clothes: the one before stays. */
function Counter({ name, quantity, onChange }: CounterProps) {
  const [typed, setTyped] = useState<string | null>(null)
  /** What was typed and is no number of clothes. It stays below the box until somebody goes on here. */
  const [refused, setRefused] = useState<string | null>(null)
  /** What was chosen before somebody typed. A number that is not possible leaves it as it was, not the first digits of it. */
  const before = useRef(quantity)
  const isWhole = (text: string) => /^\d+$/.test(text) && Number(text) <= MOST_PIECES

  function type(text: string) {
    setTyped(text)
    setRefused(null)
    if (isWhole(text)) onChange(Number(text))
    else if (text !== '') onChange(before.current)
  }

  function step(by: number) {
    setRefused(null)
    onChange(quantity + by)
  }

  function leave() {
    if (typed === '') onChange(0)
    else if (typed !== null && !isWhole(typed)) setRefused(typed)
    setTyped(null)
  }

  return (
    <span className="flex max-w-full flex-none flex-wrap items-center justify-end gap-1">
      <button type="button" onClick={() => step(-1)} disabled={quantity === 0} aria-label={`Remove one: ${name}`} className="btn-plain w-12 min-w-0 max-w-[56px] px-0">
        <Minus className="h-5 w-5" aria-hidden />
      </button>
      <input
        inputMode="numeric"
        aria-label={`Number of ${name}`}
        value={typed ?? quantity}
        aria-invalid={typed !== null && typed !== '' && !isWhole(typed)}
        onFocus={(event) => {
          before.current = quantity
          event.target.select()
        }}
        onChange={(event) => type(latinDigits(event.target.value).trim())}
        onBlur={leave}
        className="h-11 w-12 max-w-[72px] rounded-lg bg-transparent text-center text-lg font-bold aria-[invalid=true]:text-bad aria-[invalid=true]:bg-bad-soft"
      />
      <button type="button" onClick={() => step(1)} disabled={quantity >= MOST_PIECES} aria-label={`Add one: ${name}`} className="btn-main w-12 min-w-0 max-w-[56px] px-0">
        <Plus className="h-5 w-5" aria-hidden />
      </button>
      {refused ? (
        <span role="alert" className="block w-full max-w-60 text-right text-sm font-bold text-bad">
          <span>{`“${refused}” is not possible. Please enter a whole number from 0 to ${MOST_PIECES}.`}</span> <span>{quantity === 1 ? '1 piece is chosen.' : `${quantity} pieces are chosen.`}</span>
        </span>
      ) : null}
    </span>
  )
}

type FinishChoiceProps = { line: CartLine; name: string; onChange: (finish: Finish) => void }

/** Folded or on a hanger. */
function FinishChoice({ line, name, onChange }: FinishChoiceProps) {
  return (
    <span role="group" aria-label={name} className="flex flex-wrap gap-3">
      {(Object.keys(finishNames) as Finish[]).map((finish) => (
        <button key={finish} type="button" aria-pressed={line.finish === finish} onClick={() => onChange(finish)} className={`${plainButton} px-4`}>
          <FinishPicture finish={finish} />
        </button>
      ))}
    </span>
  )
}

type ChosenLineProps = { line: CartLine; name: string; onChange: (change: Partial<CartLine>) => void; onSplit?: () => void }

/** Pieces that are chosen: folded or on a hanger, and what to look out for. */
function ChosenLine({ line, name, onChange, onSplit }: ChosenLineProps) {
  const [withNote, setWithNote] = useState(line.notes !== '')
  return (
    <li className="py-4">
      <p className="font-bold">
        {line.quantity} × {name}
      </p>
      <div className="mt-2">
        <FinishChoice line={line} name={name} onChange={(finish) => onChange({ finish })} />
      </div>
      {withNote ? (
        <input
          className={`${inputStyle} mt-3`}
          aria-label={`Note for ${name}`}
          placeholder="For example: old stain, left sleeve"
          maxLength={300}
          value={line.notes}
          onChange={(event) => onChange({ notes: event.target.value })}
        />
      ) : null}
      {isFull(line.notes, 300) ? <p className="mt-1 text-sm text-warn">A note can have 300 letters. The rest is not kept.</p> : null}
      <div className="mt-1 flex flex-wrap gap-x-5">
        {withNote ? null : (
          <button type="button" className="btn-text" onClick={() => setWithNote(true)}>
            Add a note
          </button>
        )}
        {onSplit ? (
          <button type="button" className="btn-text" onClick={onSplit}>
            Add different instructions for one item
          </button>
        ) : null}
      </div>
    </li>
  )
}
