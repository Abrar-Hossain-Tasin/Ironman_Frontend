'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { TriangleAlert } from 'lucide-react'
import { officeOrderPage } from '@/lib/menu'
import { toast } from '@/lib/toast'
import { AddressWords } from '@/components/customer/address-editor'
import { AdminLiveLocations } from '@/components/admin/admin-live-locations'
import { GiveVisits } from '@/components/admin/give-visits'
import { SameDayMark } from '@/components/orders/same-day'
import { DateInput } from '@/components/ui/date-input'
import { mainButton, plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { StopBadge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { addDays, dayText, timeText, today } from '@/lib/days'
import { isOpenVisit, pieces, stopNames, visitText } from '@/lib/orders'
import { useRefresh } from '@/lib/use-refresh'
import { cn, formatBdt, localPhone } from '@/lib/utils'
import type { PlanResponse, PlanRow } from '@/types'

const NOBODY = 'Nobody'
const isOpen = (row: PlanRow) => isOpenVisit(row.stop)
/** A parcel that is out has to come back to the shop before somebody else can have it. */
const canGive = (row: PlanRow) => isOpen(row) && !(row.stop.kind === 'delivery' && row.orderStatus === 'out_for_delivery')
const manOf = (row: PlanRow) => row.stop.deliveryMan ?? NOBODY

/** The visits of a day by time and area. Every visit has one delivery man, and one tap moves it to another one. */
export function AdminPlanning() {
  const wanted = useSearchParams().get('day')
  const [day, setDay] = useState(wanted && /^\d{4}-\d\d-\d\d$/.test(wanted) ? wanted : today())
  const [plan, setPlan] = useState<PlanResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const asked = useSearchParams().get('who')
  const [who, setWho] = useState<string | null>(asked === 'nobody' ? NOBODY : null)
  const [chosen, setChosen] = useState<Set<string>>(new Set())
  const [giving, setGiving] = useState<PlanRow[] | null>(null)

  const load = useCallback(async () => {
    try {
      setPlan(await apiFetch<PlanResponse>(`/admin/stops?day=${day}`))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The visits could not be loaded.')
    }
  }, [day])

  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 30)

  function show(next: string) {
    if (!next || next === day) return
    setDay(next)
    setPlan(null)
    setWho(null)
    setChosen(new Set())
  }

  const rows = useMemo(() => plan?.stops.filter((row) => !who || manOf(row) === who) ?? [], [plan, who])
  const all = useMemo(() => [...(plan?.stops ?? []), ...(plan?.leftOver ?? [])], [plan])
  // What somebody else has finished or given away in the meantime falls out by itself
  const selected = all.filter((row) => chosen.has(row.stop.id) && canGive(row))

  /** For each delivery man, so many visits are still to do. Nobody comes first, because that is what has to be done now. */
  const people = useMemo(() => {
    const counts = new Map<string, number>()
    plan?.stops.forEach((row) => counts.set(manOf(row), (counts.get(manOf(row)) ?? 0) + (isOpen(row) ? 1 : 0)))
    return [...counts].sort(([one], [other]) => Number(other === NOBODY) - Number(one === NOBODY) || one.localeCompare(other))
  }, [plan])

  /** "2 pm – 4 pm", and in it the areas. */
  const windows = useMemo(() => {
    const groups = new Map<string, Map<string, PlanRow[]>>()
    for (const row of rows.filter(isOpen)) {
      const time = timeText(row.stop)
      const areas = groups.get(time) ?? new Map<string, PlanRow[]>()
      const area = row.stop.place?.area ?? ''
      areas.set(area, [...(areas.get(area) ?? []), row])
      groups.set(time, areas)
    }
    return [...groups].map(([time, areas]) => [time, [...areas].sort(([one], [other]) => one.localeCompare(other))] as const)
  }, [rows])

  function toggle(ids: string[], on: boolean) {
    setChosen((current) => {
      const next = new Set(current)
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)))
      return next
    })
  }

  const rowProps = (row: PlanRow) => ({
    row,
    withBoxes: free.length > 0,
    chosen: chosen.has(row.stop.id),
    onChoose: (on: boolean) => toggle([row.stop.id], on),
    onGive: () => setGiving([row])
  })
  const visitsOf: Record<string, number> = {}
  plan?.stops.filter(isOpen).forEach((row) => (visitsOf[manOf(row)] = (visitsOf[manOf(row)] ?? 0) + 1))
  const free = rows.filter(canGive).map((row) => row.stop.id)
  const allChosen = free.length > 0 && free.every((id) => chosen.has(id))

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        {[0, 1, 2, 3].map((count) => addDays(today(), count)).map((next) => (
          <button key={next} type="button" aria-pressed={next === day} onClick={() => show(next)} className={plainButton}>
            {dayText(next)}
          </button>
        ))}
        <DateInput aria-label="Another day" value={day} onChange={(event) => show(event.target.value)} className="w-44" />
      </div>

      {error ? <LoadError text={error} onRetry={load} className="mb-4" /> : null}
      {!plan && !error ? <TableSkeleton rows={6} /> : null}

      {plan?.leftOver.length ? (
        <section className="mb-8" aria-label="Not completed">
          <div className="note-bad mb-4">
            <h2 className="font-bold">Not completed on the scheduled day</h2>
            <p className="text-sm">Call the customer, then open the order and choose a new time.</p>
          </div>
          <ul className="card lines px-5">
            {plan.leftOver.map((row) => (
              <VisitRow key={row.stop.id} {...rowProps(row)} withDay />
            ))}
          </ul>
        </section>
      ) : null}

      {plan ? (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-3" role="group" aria-label="Show visits for">
            <button type="button" aria-pressed={!who} onClick={() => setWho(null)} className={plainButton}>
              All {plan.stops.filter(isOpen).length}
            </button>
            {people.map(([name, count]) => (
              <button key={name} type="button" aria-pressed={who === name} onClick={() => setWho(who === name ? null : name)} className={plainButton}>
                {name === NOBODY && count ? <TriangleAlert className="h-5 w-5 text-alarm" aria-hidden /> : null}
                {name} {count}
              </button>
            ))}
            {free.length > 1 ? (
              <button type="button" onClick={() => toggle(free, !allChosen)} className="btn-text ml-auto">
                {allChosen ? 'Choose none' : who ? `Choose all of ${who}` : 'Choose all'}
              </button>
            ) : null}
          </div>

          {people.length ? <p className="-mt-2 mb-5 text-sm text-muted">The numbers are the visits that are still to do.</p> : null}
          {rows.length === 0 ? <p className="card mb-8 p-6 font-bold">{plan.stops.length ? 'Every visit of this day has a delivery man.' : 'No visits on this day.'}</p> : null}

          {windows.map(([time, areas]) => (
            <section key={time} className="mb-8" aria-label={time}>
              <h2 className="mb-2 text-xl font-bold">{time}</h2>
              <div className="space-y-5">
                {areas.map(([area, visits]) => (
                  <div key={area}>
                    <h3 className="label mb-2">
                      {area}, {visits.length === 1 ? '1 visit' : `${visits.length} visits`}
                    </h3>
                    <ul className="card lines px-5">
                      {visits.map((row) => (
                        <VisitRow key={row.stop.id} {...rowProps(row)} />
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ))}
          {rows.length > 0 && rows.every((row) => !isOpen(row)) ? <p className="card mb-5 p-6 font-bold">Every visit of this day is done.</p> : null}
          {rows.some((row) => !isOpen(row)) ? (
            <details className="card mb-8 px-5">
              <summary className="flex min-h-14 cursor-pointer items-center font-bold">{`Done or cancelled: ${rows.filter((row) => !isOpen(row)).length}`}</summary>
              <ul className="lines border-t border-line">
                {rows.filter((row) => !isOpen(row)).map((row) => (
                  <VisitRow key={row.stop.id} {...rowProps(row)} withBoxes={false} withTime />
                ))}
              </ul>
            </details>
          ) : null}
        </>
      ) : null}

      {selected.length > 0 ? (
        <div className="sticky bottom-3 z-20 mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface py-2.5 pl-5 pr-2.5 shadow-dock">
          <p className="font-bold">{selected.length} chosen</p>
          <div className="flex gap-3">
            <button type="button" className={plainButton} onClick={() => setChosen(new Set())}>
              None
            </button>
            <button type="button" className={mainButton} onClick={() => setGiving(selected)}>
              Assign a delivery man
            </button>
          </div>
        </div>
      ) : null}

      <AdminLiveLocations />

      {giving && plan ? (
        <GiveVisits
          visits={giving.map((row) => row.stop)}
          deliveryMen={plan.deliveryMen}
          visitsOf={visitsOf}
          onGiven={(message) => {
            toast.success(message)
            setChosen(new Set())
            void load()
          }}
          onClose={() => setGiving(null)}
        />
      ) : null}
    </>
  )
}

type VisitRowProps = { row: PlanRow; withBoxes: boolean; chosen: boolean; withDay?: boolean; withTime?: boolean; onChoose: (on: boolean) => void; onGive: () => void }

function VisitRow({ row, withBoxes, chosen, withDay = false, withTime = false, onChoose, onGive }: VisitRowProps) {
  const { stop } = row
  const name = `${stopNames[stop.kind]} ${row.orderNumber}`
  return (
    <li className="flex items-start gap-1 py-3">
      {/* The label makes the box big enough for a thumb */}
      {withBoxes ? <label className="tap-target -ml-3 grid flex-none place-items-center">{canGive(row) ? <input type="checkbox" aria-label={`Choose ${name}`} checked={chosen} onChange={(event) => onChoose(event.target.checked)} /> : null}</label> : null}
      <div className="min-w-0 flex-1 text-sm text-muted">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p>
            <strong className="text-base text-ironman-navy">{stopNames[stop.kind]}</strong>{' '}
            <Link href={officeOrderPage(row.orderId)} className="link py-2">
              {row.orderNumber}
            </Link>
            {stop.tripNumber > 1 ? `, trip ${stop.tripNumber}` : ''}
          </p>
          <span className="flex flex-wrap gap-2">
            {row.sameDay ? <SameDayMark /> : null}
            <StopBadge state={stop.state} />
          </span>
        </div>
        {withDay ? <p className="font-bold">{visitText(stop)}</p> : withTime ? <p>{timeText(stop)}</p> : null}
        <p>
          {row.customer}
          {stop.place ? (
            <>
              ,{' '}
              <a href={`tel:${stop.place.contactPhone}`} className="link py-2">
                {localPhone(stop.place.contactPhone)}
              </a>
            </>
          ) : null}
        </p>
        {stop.place ? <p><AddressWords address={stop.place} /></p> : null}
        <p>
          {pieces(row.pieces)}, {formatBdt(row.total)}
          {row.bagNumber ? `, bag ${row.bagNumber}` : ''}
        </p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <p className={cn('font-bold', stop.deliveryMan ? 'text-ironman-navy' : 'text-bad')}>{stop.deliveryMan ?? 'Unassigned'}</p>
          {canGive(row) ? (
            <button type="button" onClick={onGive} className={plainButton} aria-label={`${stop.deliveryMan ? 'Reassign' : 'Assign'}: ${name}`}>
              {stop.deliveryMan ? 'Reassign' : 'Assign'}
            </button>
          ) : isOpen(row) ? (
            <p>The parcel is out. Somebody else can only have it when it is back in the shop.</p>
          ) : null}
        </div>
      </div>
    </li>
  )
}
