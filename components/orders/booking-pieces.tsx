'use client'

import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { finishNames, FinishPicture } from '@/components/orders/finish-picture'
import { inputStyle } from '@/components/ui/form'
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

  return (
    <div className="space-y-4">
      {clothingTypes.map((clothing) => {
        const cells = categories.flatMap((category) => pricing.filter((cell) => cell.clothingTypeId === clothing.id && cell.serviceCategoryId === category.id))
        const own = lines.filter((line) => line.clothingTypeId === clothing.id)
        if (!cells.length) return null
        return (
          <article key={clothing.id} className="rounded-lg border border-ironman-navy-100 p-4">
            <h3 className="text-lg font-bold text-ironman-navy">{clothing.name}</h3>
            <ul className="mt-2 divide-y divide-ironman-navy-100">
              {cells.map((cell) => {
                const quantity = own.filter((line) => isLine(line, cell)).reduce((sum, line) => sum + line.quantity, 0)
                const name = `${clothing.name}, ${cell.serviceCategoryName}`
                return (
                  <li key={cell.id} className="flex items-center justify-between gap-3 py-2">
                    <span>
                      <span className="block font-semibold text-ironman-navy">{cell.serviceCategoryName}</span>
                      <span className="text-sm text-gray-600">{formatBdt(cell.price)} each</span>
                    </span>
                    <Counter name={name} quantity={quantity} onChange={(total) => setTotal(cell, total)} />
                  </li>
                )
              })}
            </ul>
            {own.length ? (
              <div className="mt-3 space-y-2">
                {own.map((line) => (
                  <LineCard
                    key={line.key}
                    line={line}
                    name={`${clothing.name}, ${categories.find((category) => category.id === line.serviceCategoryId)?.name ?? ''}`}
                    onChange={(change) => onChange(changeLine(line.key, change))}
                    onSplit={line.quantity > 1 ? () => split(line) : undefined}
                  />
                ))}
              </div>
            ) : null}
          </article>
        )
      })}
    </div>
  )
}

/** Plus and minus, and for a hundred towels the number can be typed. */
function Counter({ name, quantity, onChange }: { name: string; quantity: number; onChange: (quantity: number) => void }) {
  return (
    <span className="flex shrink-0 items-center gap-2">
      <button
        type="button"
        onClick={() => onChange(quantity - 1)}
        disabled={quantity === 0}
        aria-label={`One less: ${name}`}
        className="tap-target focus-ring grid place-items-center rounded-lg border border-ironman-navy-100 text-ironman-navy disabled:opacity-40"
      >
        <Minus className="h-5 w-5" aria-hidden />
      </button>
      <input
        inputMode="numeric"
        aria-label={`Number of ${name}`}
        value={quantity}
        onFocus={(event) => event.target.select()}
        onChange={(event) => onChange(Math.min(MOST_PIECES, Number(latinDigits(event.target.value).replace(/\D/g, ''))))}
        className="focus-ring h-11 w-12 rounded-lg text-center text-lg font-bold text-ironman-navy"
      />
      <button
        type="button"
        onClick={() => onChange(quantity + 1)}
        disabled={quantity >= MOST_PIECES}
        aria-label={`One more: ${name}`}
        className="tap-target focus-ring grid place-items-center rounded-lg bg-ironman-red text-white disabled:opacity-40"
      >
        <Plus className="h-5 w-5" aria-hidden />
      </button>
    </span>
  )
}

type LineCardProps = { line: CartLine; name: string; onChange: (change: Partial<CartLine>) => void; onSplit?: () => void }

function LineCard({ line, name, onChange, onSplit }: LineCardProps) {
  const [withNote, setWithNote] = useState(line.notes !== '')
  return (
    <div className="rounded-lg bg-ironman-navy-50 p-3" role="group" aria-label={`${line.quantity} × ${name}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ironman-navy">
          {line.quantity} × {name}
        </p>
        <div className="flex overflow-hidden rounded-lg border border-ironman-navy-100">
          {(Object.keys(finishNames) as Finish[]).map((finish) => (
            <button
              key={finish}
              type="button"
              aria-pressed={line.finish === finish}
              onClick={() => onChange({ finish })}
              className={cn('tap-target focus-ring px-3 text-sm font-semibold', line.finish === finish ? 'bg-white ring-2 ring-inset ring-ironman-red' : 'bg-transparent')}
            >
              <FinishPicture finish={finish} />
            </button>
          ))}
        </div>
      </div>
      {withNote ? (
        <input
          className={`${inputStyle} bg-white`}
          aria-label={`Note for ${name}`}
          placeholder="For example: old stain, left sleeve"
          maxLength={300}
          value={line.notes}
          onChange={(event) => onChange({ notes: event.target.value })}
        />
      ) : null}
      <div className="mt-1 flex flex-wrap gap-4 text-sm font-semibold text-ironman-red">
        {withNote ? null : (
          <button type="button" className="focus-ring min-h-11 rounded" onClick={() => setWithNote(true)}>
            Add a note
          </button>
        )}
        {onSplit ? (
          <button type="button" className="focus-ring min-h-11 rounded" onClick={onSplit}>
            One of them is different
          </button>
        ) : null}
      </div>
    </div>
  )
}
