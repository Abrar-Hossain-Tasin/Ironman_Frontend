'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from '@/lib/toast'
import { addressText } from '@/components/customer/address-editor'
import { AdminLiveLocations } from '@/components/admin/admin-live-locations'
import { GiveVisits } from '@/components/admin/give-visits'
import { inputStyle, mainButton, plainButton } from '@/components/ui/form'
import { TableSkeleton } from '@/components/ui/skeleton'
import { StopBadge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { addDays, dayText, timeText, today } from '@/lib/days'
import { pieces, stopNames, visitText } from '@/lib/orders'
import { useRefresh } from '@/lib/use-refresh'
import { cn, formatBdt, localPhone } from '@/lib/utils'
import type { PlanResponse, PlanRow } from '@/types'

const NOBODY = 'Nobody'
const isOpen = (row: PlanRow) => ['open', 'planned', 'on_the_way', 'arrived'].includes(row.stop.state)
/** A parcel that is out has to come back to the shop before somebody else can have it. */
const canGive = (row: PlanRow) => isOpen(row) && !(row.stop.kind === 'delivery' && row.orderStatus === 'out_for_delivery')
const manOf = (row: PlanRow) => row.stop.deliveryMan ?? NOBODY

/** The visits of a day by time and area. Every visit has one delivery man, and one tap moves it to another one. */
export function AdminPlanning() {
  const [day, setDay] = useState(today())
  const [plan, setPlan] = useState<PlanResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [who, setWho] = useState<string | null>(null)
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
    for (const row of rows) {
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
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {[0, 1, 2, 3].map((count) => addDays(today(), count)).map((next) => (
          <button key={next} type="button" aria-pressed={next === day} onClick={() => show(next)} className={next === day ? mainButton : plainButton}>
            {dayText(next)}
          </button>
        ))}
        <input type="date" aria-label="Another day" value={day} onChange={(event) => show(event.target.value)} className={cn(inputStyle, 'mt-0 w-auto bg-white')} />
      </div>

      {error ? <p className="mb-4 font-semibold text-ironman-red">{error}</p> : null}
      {!plan ? <TableSkeleton rows={6} /> : null}

      {plan?.leftOver.length ? (
        <section className="mb-6 rounded-lg border border-ironman-red bg-ironman-red-50 p-4" aria-label="Not done">
          <h2 className="font-bold text-ironman-navy">Not done on the day they were planned</h2>
          <p className="mb-2 text-sm text-gray-700">Call the customer, then open the order and choose a new time.</p>
          <ul className="space-y-2">
            {plan.leftOver.map((row) => (
              <VisitRow key={row.stop.id} {...rowProps(row)} withDay />
            ))}
          </ul>
        </section>
      ) : null}

      {plan ? (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="Show the visits of">
            <Chip active={!who} onClick={() => setWho(null)} label={`All ${plan.stops.length}`} />
            {people.map(([name, count]) => (
              <Chip key={name} active={who === name} alarm={name === NOBODY} onClick={() => setWho(who === name ? null : name)} label={`${name} ${count}`} />
            ))}
            {free.length > 1 ? (
              <button type="button" onClick={() => toggle(free, !allChosen)} className="tap-target focus-ring ml-auto rounded px-2 text-sm font-semibold text-ironman-red">
                {allChosen ? 'Choose none' : who ? `Choose all of ${who}` : 'Choose all'}
              </button>
            ) : null}
          </div>

          {rows.length === 0 ? <p className="rounded-lg bg-white p-5 font-semibold text-ironman-navy shadow-soft">No visits on this day.</p> : null}

          {windows.map(([time, areas]) => (
            <section key={time} className="mb-5" aria-label={time}>
              <h2 className="mb-2 font-bold text-ironman-navy">{time}</h2>
              <div className="space-y-3">
                {areas.map(([area, visits]) => (
                  <div key={area}>
                    <h3 className="mb-1 text-sm font-semibold text-gray-600">
                      {area}, {visits.length === 1 ? '1 visit' : `${visits.length} visits`}
                    </h3>
                    <ul className="space-y-2">
                      {visits.map((row) => (
                        <VisitRow key={row.stop.id} {...rowProps(row)} />
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </>
      ) : null}

      {selected.length > 0 ? (
        <div className="sticky bottom-0 z-20 -mx-1 mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ironman-navy-100 bg-white p-3 shadow-luxury">
          <p className="font-semibold text-ironman-navy">{selected.length} chosen</p>
          <div className="flex gap-2">
            <button type="button" className={plainButton} onClick={() => setChosen(new Set())}>
              None
            </button>
            <button type="button" className={mainButton} onClick={() => setGiving(selected)}>
              Give to a delivery man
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

function Chip({ label, active, alarm = false, onClick }: { label: string; active: boolean; alarm?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'tap-target focus-ring rounded-full border px-4 text-sm font-semibold',
        active ? 'border-ironman-navy bg-ironman-navy text-white' : alarm ? 'border-ironman-red bg-ironman-red-50 text-ironman-red' : 'border-ironman-navy-100 bg-white text-ironman-navy'
      )}
    >
      {label}
    </button>
  )
}

type VisitRowProps = { row: PlanRow; chosen: boolean; withDay?: boolean; onChoose: (on: boolean) => void; onGive: () => void }

function VisitRow({ row, chosen, withDay = false, onChoose, onGive }: VisitRowProps) {
  const { stop } = row
  const name = `${stopNames[stop.kind]} ${row.orderNumber}`
  return (
    <li className="flex items-start gap-3 rounded-lg border border-ironman-navy-100 bg-white p-3">
      {canGive(row) ? (
        <input type="checkbox" aria-label={`Choose ${name}`} checked={chosen} onChange={(event) => onChoose(event.target.checked)} className="mt-1 h-6 w-6 shrink-0 accent-ironman-red" />
      ) : (
        <span className="w-6 shrink-0" />
      )}
      <div className="min-w-0 flex-1 text-sm text-gray-700">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p>
            <strong className="text-ironman-navy">{stopNames[stop.kind]}</strong>{' '}
            <Link href={`/admin/orders/${row.orderId}`} className="font-semibold text-ironman-red">
              {row.orderNumber}
            </Link>
            {stop.tripNumber > 1 ? `, trip ${stop.tripNumber}` : ''}
          </p>
          <StopBadge state={stop.state} />
        </div>
        {withDay ? <p className="font-semibold text-ironman-navy">{visitText(stop)}</p> : null}
        <p>
          {row.customer}
          {stop.place ? (
            <>
              ,{' '}
              <a href={`tel:${stop.place.contactPhone}`} className="font-semibold text-ironman-red">
                {localPhone(stop.place.contactPhone)}
              </a>
            </>
          ) : null}
        </p>
        {stop.place ? <p>{addressText(stop.place)}</p> : null}
        <p>
          {pieces(row.pieces)}, {formatBdt(row.total)}
          {row.bagNumber ? `, bag ${row.bagNumber}` : ''}
        </p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <p className={cn('font-semibold', stop.deliveryMan ? 'text-ironman-navy' : 'text-ironman-red')}>{stop.deliveryMan ?? 'Nobody has it'}</p>
          {canGive(row) ? (
            <button type="button" onClick={onGive} className={plainButton} aria-label={`${stop.deliveryMan ? 'Give to somebody else' : 'Give to a delivery man'}: ${name}`}>
              {stop.deliveryMan ? 'Somebody else' : 'Give'}
            </button>
          ) : null}
        </div>
      </div>
    </li>
  )
}
