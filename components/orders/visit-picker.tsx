'use client'

import { useEffect, useRef, useState } from 'react'
import { apiFetch, endpoints } from '@/lib/api'
import { dayText, timeText } from '@/lib/days'
import { pieces } from '@/lib/orders'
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
      .catch((err) => !old && setError(err instanceof Error ? err.message : 'The available days could not be loaded.'))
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

/** There is room, but not for so many pieces. */
function isTooSmall(day: DayResponse, forPieces: number) {
  return day.open && day.piecesLeft > 0 && day.piecesLeft < forPieces && day.windows.some((window) => window.left > 0)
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
    const row = strip.current
    const chosenDay = row?.querySelector('[aria-pressed=true]')?.getBoundingClientRect()
    if (!row || !chosenDay) return
    // Only the row moves. scrollIntoView would move the page too, and hide the question above
    const place = row.getBoundingClientRect()
    row.scrollLeft += chosenDay.left + chosenDay.width / 2 - place.left - place.width / 2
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
      <legend className="heading">{title}</legend>
      {/* Above the days, or somebody looks for one that is not there */}
      {forPieces > 0 && shown.length > 0 && !shown.some((day) => hasRoom(day, forPieces)) ? (
        <p className="note-warn mt-3 text-sm font-bold">{later ? `No day in this list has room for ${pieces(forPieces)}. Please check later dates or call us.` : `No day that can be booked has room for ${pieces(forPieces)}. Please make two orders on different days, or call us.`}</p>
      ) : null}
      {/* A finger pushes the days to the side, on a big screen all of them are there */}
      <div ref={strip} className="-mx-4 flex gap-3 overflow-x-auto px-4 py-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {shown.map((day) => {
          const free = day.day === planned?.day || hasRoom(day, forPieces)
          const active = day.day === value?.day
          return (
            <button key={day.day} type="button" aria-pressed={active} disabled={!free} onClick={() => choose(day)} className="btn-plain flex-none flex-col gap-0.5 px-4">
              {dayText(day.day)}
              {free ? null : <span className="block text-xs font-normal">{!day.open ? (day.note ?? 'Closed') : !day.windows.length ? 'Too late today' : isTooSmall(day, forPieces) ? 'Not enough room' : 'Fully booked'}</span>}
            </button>
          )
        })}
        {later ? (
          <button type="button" onClick={later} className="btn-text shrink-0">
            Later dates
          </button>
        ) : null}
      </div>
      {chosen ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(12rem,100%),1fr))] gap-3">
          {chosen.windows.map((window) => {
            const free = isFree(chosen, window)
            const active = window.id === value?.windowId
            return (
              <button key={window.id} type="button" aria-pressed={active} disabled={!free} onClick={() => onChange({ day: chosen.day, windowId: window.id })} className="btn-plain min-h-14 flex-col gap-0.5 px-3">
                {timeText(window)}
                {window.left === 0 && !active ? <span className="block text-xs font-normal">Fully booked</span> : null}
                {window.left > 0 && window.left < FEW ? <span className="block text-xs font-normal">Only {window.left} left</span> : null}
              </button>
            )
          })}
        </div>
      ) : null}
      {chosen && !chosen.windows.length ? <p className="text-sm text-muted">No time is left on this day. Please choose another one.</p> : null}
    </fieldset>
  )
}

