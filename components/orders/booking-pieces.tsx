'use client'

import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { finishNames, FinishPicture } from '@/components/orders/finish-picture'
import { ClothIcon } from '@/components/ui/cloth-icon'
import { inputStyle, plainButton } from '@/components/ui/form'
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
  const isLine = (line: CartLine, cell: PricingCell) => line.clothingTypeId === cell.clothingTypeId && line.serviceCategoryId === cell.serviceCategoryId

  /** More pieces go to the first line of their kind, fewer are taken from the last ones. */
  function setTotal(cell: PricingCell, total: number) {
    const own = lines.filter((line) => isLine(line, cell))
    let change = total - own.reduce((sum, line) => sum + line.quantity, 0)
    if (!own.length) {
      if (total > 0) {
        onChange([
          ...lines,
          { key: newKey(), clothingTypeId: cell.clothingTypeId, serviceCategoryId: cell.serviceCategoryId, quantity: total, finish: 'fold', notes: '' }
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
      <div role="group" aria-label="Clothes" className="grid grid-cols-4 items-start gap-x-2 gap-y-4 sm:grid-cols-6">
        {offered.map((clothing) => {
          const count = countOf(lines.filter((line) => line.clothingTypeId === clothing.id))
          const isShown = clothing.id === shown?.id
          return (
            <button key={clothing.id} type="button" aria-pressed={isShown} onClick={() => setShownId(clothing.id)} className="rounded-2xl text-center text-sm font-bold leading-tight">
              <span className={cn('relative mx-auto mb-2 grid h-16 w-16 place-items-center rounded-2xl', isShown ? 'border border-ironman-red text-ironman-red shadow-in' : 'shadow-out-sm')}>
                <ClothIcon name={clothing.name} className="h-7 w-7" />
                {count ? <span className="absolute -right-2 -top-2 grid h-6 min-w-6 place-items-center rounded-full bg-ironman-red px-1.5 text-xs text-white">{count}</span> : null}
              </span>
              {clothing.name}
            </button>
          )
        })}
      </div>

      {shown ? (
        <ul aria-label={shown.name} className="card lines px-5">
          {cells.map((cell) => (
            <li key={cell.id} className="flex items-center justify-between gap-3 py-3">
              <span>
                <span className="block font-bold">{cell.serviceCategoryName}</span>
                <span className="text-sm text-muted">{formatBdt(cell.price)} each</span>
              </span>
              <Counter name={`${shown.name}, ${cell.serviceCategoryName}`} quantity={countOf(lines.filter((line) => isLine(line, cell)))} onChange={(total) => setTotal(cell, total)} />
            </li>
          ))}
        </ul>
      ) : null}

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

/** Plus and minus, and for a hundred towels the number can be typed. */
function Counter({ name, quantity, onChange }: CounterProps) {
  return (
    <span className="flex flex-none items-center gap-1">
      <button type="button" onClick={() => onChange(quantity - 1)} disabled={quantity === 0} aria-label={`Remove one: ${name}`} className="btn-plain w-12 px-0">
        <Minus className="h-5 w-5" aria-hidden />
      </button>
      <input
        inputMode="numeric"
        aria-label={`Number of ${name}`}
        value={quantity}
        onFocus={(event) => event.target.select()}
        onChange={(event) => onChange(Math.min(MOST_PIECES, Number(latinDigits(event.target.value).replace(/\D/g, ''))))}
        className="h-11 w-12 rounded-lg bg-transparent text-center text-lg font-bold"
      />
      <button type="button" onClick={() => onChange(quantity + 1)} disabled={quantity >= MOST_PIECES} aria-label={`Add one: ${name}`} className="btn-main w-12 px-0">
        <Plus className="h-5 w-5" aria-hidden />
      </button>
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
      <div role="group" aria-label={name} className="mt-2 flex flex-wrap gap-3">
        {(Object.keys(finishNames) as Finish[]).map((finish) => (
          <button key={finish} type="button" aria-pressed={line.finish === finish} onClick={() => onChange({ finish })} className={`${plainButton} px-4`}>
            <FinishPicture finish={finish} />
          </button>
        ))}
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
