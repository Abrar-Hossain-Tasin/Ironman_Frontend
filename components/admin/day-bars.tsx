'use client'

import { useEffect, useState } from 'react'
import { dayText } from '@/lib/days'
import { cn } from '@/lib/utils'

type DayBarsProps = {
  title: string
  days: { day: string; value: number }[]
  /** How a value is written. */
  text: (value: number) => string
}

/** So many pixels a mouse needs for one bar, and a finger. If the days are narrower, some weeks make one bar. */
const FOR_MOUSE = 5
const FOR_FINGER = 24
/** In days. */
const SIZES = [1, 7, 14, 28, 56]

/** One bar for each day, or for some weeks. The one under the mouse, the finger or the keyboard says its number. */
export function DayBars({ title, days, text }: DayBarsProps) {
  const [at, setAt] = useState<number | null>(null)
  const [box, setBox] = useState<HTMLDivElement | null>(null)
  /** So many bars find place. */
  const [places, setPlaces] = useState(100)
  useEffect(() => {
    if (!box) return
    const watcher = new ResizeObserver(() => setPlaces(Math.floor(box.clientWidth / (matchMedia('(pointer: coarse)').matches ? FOR_FINGER : FOR_MOUSE))))
    watcher.observe(box)
    return () => watcher.disconnect()
  }, [box])
  const size = SIZES.find((one) => Math.ceil(days.length / one) <= places) ?? SIZES[SIZES.length - 1]
  const bars = together(days, size)
  const most = Math.max(...bars.map((bar) => bar.value))
  const best = bars.findIndex((bar) => bar.value === most)
  const shown = at === null ? null : (bars[at] ?? null)
  const nameOf = (day: string) => (size === 1 ? dayText(day, false) : size === 7 ? `week from ${dayText(day, false)}` : `${size / 7} weeks from ${dayText(day, false)}`)

  return (
    <figure aria-label={title}>
      <figcaption className="flex min-h-14 flex-wrap items-baseline justify-between gap-x-4">
        <span className="heading">{title}</span>
        {most > 0 ? (
          <span className="text-sm text-muted" aria-live="polite">
            <strong className="text-lg">{text(shown ? shown.value : most)}</strong> {shown ? nameOf(shown.day) : `most, ${nameOf(bars[best].day)}`}
          </span>
        ) : (
          <span className="text-sm text-muted">No data for this period</span>
        )}
      </figcaption>
      {/* The scale: the top line is the most, the lower one half of it */}
      <div className="relative flex gap-2">
        {most > 0
          ? [1, 0.5].filter((share) => Number.isInteger(most * share)).map((share) => (
              <span key={share} className="pointer-events-none absolute inset-x-0 z-0 border-t border-dashed border-line text-xs leading-none text-muted" style={{ top: `${(1 - share) * 100}%` }} aria-hidden>
                <span className="absolute right-0 top-1">{text(most * share)}</span>
              </span>
            ))
          : null}
        <div ref={setBox} className="relative flex h-36 min-w-0 flex-1 items-stretch border-b border-edge" onMouseLeave={() => setAt(null)}>
          {bars.map((bar, index) => (
            <button
              key={bar.day}
              type="button"
              tabIndex={index === (at ?? best) ? 0 : -1}
              aria-label={`${nameOf(bar.day)}: ${text(bar.value)}`}
              onMouseEnter={() => setAt(index)}
              onFocus={() => setAt(index)}
              onBlur={() => setAt(null)}
              onKeyDown={(event) => {
                const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
                const next = event.currentTarget.parentElement?.children[index + step]
                if (step && next instanceof HTMLElement) next.focus()
              }}
              className="flex min-w-0 flex-1 items-end justify-center px-px focus-visible:-outline-offset-2"
            >
              <span className={cn('w-full max-w-6 rounded-t', index === at ? 'bg-ironman-red' : 'bg-ironman-navy')} style={{ height: most ? `${(bar.value / most) * 100}%` : 0 }} />
            </button>
          ))}
        </div>
        {/* As wide as the words of the scale, so no bar stands behind them */}
        {most > 0 ? (
          <span className="invisible flex-none text-xs" aria-hidden>
            {text(most)}
          </span>
        ) : null}
      </div>
      <p className="mt-1 flex justify-between text-xs text-muted">
        <span>{dayText(days[0].day, false)}</span>
        <span>{dayText(days[days.length - 1].day, false)}</span>
      </p>
    </figure>
  )
}

/** Counted from the last day back: only the first bar can have fewer days, or the newest one would always look bad. */
function together(days: DayBarsProps['days'], size: number) {
  const bars: DayBarsProps['days'] = []
  days.forEach(({ day, value }, index) => {
    if (index === 0 || (days.length - index) % size === 0) bars.push({ day, value: 0 })
    bars[bars.length - 1].value += value
  })
  return bars
}
