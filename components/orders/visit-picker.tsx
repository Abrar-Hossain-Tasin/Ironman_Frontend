'use client'

import { useEffect, useRef, useState } from 'react'
import { apiFetch, endpoints } from '@/lib/api'
import { dayText, timeText } from '@/lib/days'
import { pieces } from '@/lib/orders'
import { cn } from '@/lib/utils'
import type { DayResponse } from '@/types'

export type VisitTime = { day: string; windowId: number }

/** Below this number people want to know how much room is left. */
const FEW = 4

/** The next two weeks. "later" loads everything that can be booked. */
export function useDays() {
  const [days, setDays] = useState<DayResponse[] | null>(null)
  const [count, setCount] = useState(14)
  const [error, setError] = useState<string | null>(null)
  const [asked, setAsked] = useState(0)

  useEffect(() => {
    let old = false
    apiFetch<DayResponse[]>(endpoints.days(undefined, count))
      .then((next) => {
        if (old) return
        setDays(next)
        setError(null)
      })
      .catch((err) => !old && setError(err instanceof Error ? err.message : 'The days could not be loaded.'))
    return () => {
      old = true
    }
  }, [count, asked])

  return { days, error, later: count < 31 ? () => setCount(31) : null, reload: () => setAsked((times) => times + 1) }
}

/** A day with room for a visit, and for the pieces when they have to be ready on it. */
function hasRoom(day: DayResponse, forPieces: number) {
  return day.open && day.piecesLeft >= forPieces && day.windows.some((window) => window.left > 0)
}

/** The first time that still has room. If the usual one is free on that day, it is that one. */
export function firstVisit(days: DayResponse[], from: string, forPieces = 0, usual?: number): VisitTime | null {
  const day = days.find((one) => one.day >= from && hasRoom(one, forPieces))
  const window = day?.windows.find((one) => one.left > 0 && one.id === usual) ?? day?.windows.find((one) => one.left > 0)
  return day && window ? { day: day.day, windowId: window.id } : null
}

export function isPossible(days: DayResponse[], visit: VisitTime | null, from: string, forPieces = 0) {
  const day = visit && days.find((one) => one.day === visit.day)
  return Boolean(visit && day && day.day >= from && hasRoom(day, forPieces) && day.windows.some((one) => one.id === visit.windowId && one.left > 0))
}

type VisitPickerProps = {
  title: string
  days: DayResponse[]
  value: VisitTime | null
  onChange: (visit: VisitTime) => void
  /** Earlier days are not shown. */
  from: string
  /** So many pieces have to be ready on this day. */
  forPieces?: number
  /** The time that is planned already. It stays possible, also when it is full, and earlier ones are not offered. */
  planned?: VisitTime & { startsAt: string }
  later?: (() => void) | null
}

/** A day and a time, both with one tap. */
export function VisitPicker({ title, days, value, onChange, from, forPieces = 0, planned, later }: VisitPickerProps) {
  const shown = days.filter((day) => day.day >= from)
  const chosen = days.find((day) => day.day === value?.day)
  const strip = useRef<HTMLDivElement>(null)

  // A preset day can lie outside of a small screen
  useEffect(() => {
    strip.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [value?.day])

  function isFree(day: DayResponse, window: DayResponse['windows'][number]) {
    if (planned?.day === day.day) return window.id === planned.windowId || (window.left > 0 && window.startsAt > planned.startsAt)
    return window.left > 0
  }

  function choose(day: DayResponse) {
    const same = day.windows.find((window) => window.id === value?.windowId && isFree(day, window))
    const window = same ?? day.windows.find((one) => isFree(day, one))
    if (window) onChange({ day: day.day, windowId: window.id })
  }

  return (
    <fieldset className="min-w-0">
      <legend className="font-bold text-ironman-navy">{title}</legend>
      <div ref={strip} className="-mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-2">
        {shown.map((day) => {
          const free = day.day === planned?.day || hasRoom(day, forPieces)
          const active = day.day === value?.day
          return (
            <button
              key={day.day}
              type="button"
              aria-pressed={active}
              disabled={!free}
              onClick={() => choose(day)}
              className={cn(
                'tap-target focus-ring shrink-0 rounded-lg border px-3 py-2 text-sm font-semibold',
                active ? 'border-ironman-red bg-ironman-red text-white' : 'border-ironman-navy-100 bg-white text-ironman-navy',
                !free && 'bg-gray-100 text-gray-500'
              )}
            >
              {dayText(day.day)}
              {free ? null : <span className="block text-xs font-normal">{day.open ? 'Full' : (day.note ?? 'Closed')}</span>}
            </button>
          )
        })}
        {later ? (
          <button type="button" onClick={later} className="tap-target focus-ring shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-ironman-red">
            Later days
          </button>
        ) : null}
      </div>
      {chosen ? (
        <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {chosen.windows.map((window) => {
            const free = isFree(chosen, window)
            const active = window.id === value?.windowId
            return (
              <button
                key={window.id}
                type="button"
                aria-pressed={active}
                disabled={!free}
                onClick={() => onChange({ day: chosen.day, windowId: window.id })}
                className={cn(
                  'tap-target focus-ring rounded-lg border px-3 py-2 text-sm font-semibold',
                  active ? 'border-ironman-red bg-ironman-red-50 text-ironman-red' : 'border-ironman-navy-100 bg-white text-ironman-navy',
                  !free && 'bg-gray-100 text-gray-500'
                )}
              >
                {timeText(window)}
                {window.left === 0 && !active ? <span className="block text-xs font-normal">Full</span> : null}
                {window.left > 0 && window.left < FEW ? <span className="block text-xs font-normal">Only {window.left} left</span> : null}
              </button>
            )
          })}
        </div>
      ) : null}
      {forPieces > 0 && shown.length > 0 && !shown.some((day) => hasRoom(day, forPieces)) ? (
        <p className="mt-2 text-sm font-semibold text-ironman-red">No day in this list has room for {pieces(forPieces)}. Please look at later days or call us.</p>
      ) : null}
    </fieldset>
  )
}

