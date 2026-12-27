'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { areaNames, broughtBy, risksOf, withWhatItBrings, workWords } from '@/lib/works'
import type { Right, RolesResponse, WorkArea } from '@/types'

type WorkPickerProps = {
  work: RolesResponse['work']
  ticked: Right[]
  onChange: (ticked: Right[]) => void
  /** What this person has already from the roles. It is shown, and changed there. */
  fromRoles?: Right[]
}

/** One tick for each kind of work. What comes along with a tick is ticked too and says why. */
export function WorkPicker({ work, ticked, onChange, fromRoles = [] }: WorkPickerProps) {
  const areas = [...new Set(work.map((one) => one.area))]
  const all = withWhatItBrings([...ticked, ...fromRoles], work)
  // The parts with a tick are open at the start. Later they stay as the person leaves them
  const [open] = useState<WorkArea[]>(() => areas.filter((area) => work.some((one) => one.area === area && all.includes(one.right))))

  return (
    <div className="space-y-3">
      {areas.map((area) => {
        const here = work.filter((one) => one.area === area)
        const count = here.filter((one) => all.includes(one.right)).length
        return (
          <details key={area} className="group well" open={open.includes(area) || undefined}>
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 font-bold [&::-webkit-details-marker]:hidden">
              <span>{areaNames[area]}</span>
              <span className="flex items-center gap-2 text-sm font-normal text-muted">
                <span>
                  {count} of {here.length}
                </span>
                <ChevronDown className="h-5 w-5 transition-transform group-open:rotate-180" aria-hidden />
              </span>
            </summary>
            <ul className="border-t border-line px-4 pb-2">
              {here.map(({ right }) => {
                const words = workWords[right] ?? { name: right, says: '' }
                const isFromRole = fromRoles.includes(right)
                const by = isFromRole ? [] : broughtBy(right, [...ticked, ...fromRoles], work)
                return (
                  <li key={right}>
                    <label className="flex min-h-11 items-start gap-3 py-2.5">
                      <input
                        type="checkbox"
                        className="mt-0.5"
                        checked={all.includes(right)}
                        disabled={isFromRole || by.length > 0}
                        onChange={(event) => onChange(event.target.checked ? [...ticked, right] : ticked.filter((one) => one !== right))}
                      />
                      <span className="min-w-0">
                        <span className="block font-bold">{words.name}</span>
                        <span className="block text-sm text-muted">{words.says}</span>
                        {isFromRole ? <span className="block text-sm text-good">Comes from a role above</span> : null}
                        {by.length ? <span className="block text-sm text-good">Comes along with “{workWords[by[0]]?.name ?? by[0]}”</span> : null}
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </details>
        )
      })}
    </div>
  )
}

/** Safer with two people. It can be saved all the same, that is for the owner to decide. */
export function RiskNote({ work }: { work: Right[] }) {
  const risks = risksOf(work)
  if (!risks.length) return null
  return (
    <div className="note-warn" role="status">
      <p className="font-bold">Safer with two people</p>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
        {risks.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
      <p className="mt-2 text-sm">You can save it all the same. The history shows who allowed it.</p>
    </div>
  )
}

/** The ticked work in a few words, for a card. */
export function WorkText({ work }: { work: Right[] }) {
  if (!work.length) return <p className="text-sm text-muted">No work ticked.</p>
  return (
    <ul className="flex flex-wrap gap-1.5">
      {work.map((right) => (
        <li key={right} className="rounded-full border border-line bg-page px-2.5 py-1 text-xs font-bold text-ironman-navy">
          {workWords[right]?.name ?? right}
        </li>
      ))}
    </ul>
  )
}
