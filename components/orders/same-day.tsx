import { Zap } from 'lucide-react'
import { formatBdt } from '@/lib/utils'
import type { OrderResponse } from '@/types'

/** The clothes go back on the day they were collected. Whoever works with them sees it first. */
export function SameDayMark() {
  return (
    <span className="pill bg-ironman-tint text-ironman-red-dark">
      <Zap className="h-3.5 w-3.5 flex-none fill-current" aria-hidden />
      Same day
    </span>
  )
}

/** Below the bill: why the extra price is not on it any more. */
export function SameDayNote({ order }: { order: OrderResponse }) {
  return order.sameDay?.result === 'off' ? <p className="mt-3 text-sm text-muted">The clothes did not come back on the same day, so the extra price for it is off.</p> : null
}

type SameDayChoiceProps = {
  /** What the work needs otherwise. */
  days: number
  /** What it needs on the same day. Null: never. */
  hours: number | null
  /** On top of the price. */
  extra: number
  chosen: boolean
  onChoose: (sameDay: boolean) => void
  /** Why it is not possible at the moment. */
  whyNot: string | null
}

/** Normal, or back on the day of the pickup for a higher price. */
export function SameDayChoice({ days, hours, extra, chosen, onChoose, whyNot }: SameDayChoiceProps) {
  return (
    <fieldset>
      <legend className="heading">How soon do you need your clothes?</legend>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <button type="button" aria-pressed={!chosen} onClick={() => onChoose(false)} className="option">
          <span className="flex flex-wrap justify-between gap-x-3 font-bold">
            <span>Normal</span>
            <span>No extra price</span>
          </span>
          <span className="mt-1 block text-sm text-muted">{days === 1 ? 'Back the next day at the earliest' : `Back ${days} days after the pickup at the earliest`}</span>
        </button>
        <button type="button" aria-pressed={chosen} disabled={whyNot !== null} onClick={() => onChoose(true)} className="option">
          <span className="flex flex-wrap justify-between gap-x-3 font-bold">
            <span className="flex items-center gap-1.5">
              <Zap className="h-4 w-4 flex-none fill-current text-ironman-red" aria-hidden />
              Same day
            </span>
            {whyNot ? null : <span>+ {formatBdt(extra)}</span>}
          </span>
          <span className="mt-1 block text-sm text-muted">{whyNot ?? (hours === 1 ? 'Back 1 hour after the pickup at the earliest' : `Back ${hours} hours after the pickup at the earliest`)}</span>
        </button>
      </div>
    </fieldset>
  )
}
