'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ChangeList } from '@/components/ui/change-list'
import { DateInput } from '@/components/ui/date-input'
import { Dialog, Field, inputStyle, plainButton, ReasonField } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { apiFetch } from '@/lib/api'
import { useRight } from '@/lib/auth-store'
import { clockText, dayText, hourText, today } from '@/lib/days'
import { officeOrderPage } from '@/lib/menu'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { cn } from '@/lib/utils'
import type { WayGap, WayResponse, WayRule, WaysResponse, WayStay } from '@/types'

const card = 'card p-5 sm:p-6'

const WayMap = dynamic(() => import('@/components/tracking/way-map'), {
  ssr: false,
  loading: () => <div className="well h-80 animate-pulse" />
})

const reasons: Record<WayGap['reason'], string> = {
  switched_off: 'The location of the phone was switched off',
  not_allowed: 'The app was not allowed to read the location',
  fake: 'Another app made up the location',
  silent: 'Nothing came from the phone'
}

function lengthText(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return [hours ? `${hours} ${hours === 1 ? 'hour' : 'hours'}` : '', rest || !hours ? `${rest} ${rest === 1 ? 'minute' : 'minutes'}` : ''].filter(Boolean).join(' ')
}

/** Where the delivery men were, how long they stood there, and who may see them. */
export function AdminWays() {
  const [data, setData] = useState<WaysResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [day, setDay] = useState(today())
  const [chosen, setChosen] = useState<string | null>(null)

  const isFuture = day > today()
  const load = useCallback(async () => {
    if (day > today()) return
    try {
      setData(await apiFetch<WaysResponse>(`/admin/ways?day=${day}`))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The day could not be loaded.')
    }
  }, [day])
  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 60, day === today())

  if (!data) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={6} />
  const shown = data.men.find((man) => man.id === chosen) ?? data.men.find((man) => man.lastSeenAt) ?? data.men[0]

  return (
    <div className="space-y-6">
      <Rule rule={data.rule} onSaved={() => void load()} />

      <section className={cn(card, 'space-y-5')} aria-label="The day">
        <Field label="Day" className="max-w-xs">
          <DateInput value={day} min={data.firstDay} max={today()} required onChange={(event) => event.target.value && setDay(event.target.value)} />
        </Field>
        {/* The field does not stop somebody who types the day */}
        {isFuture ? <p className="note-warn font-bold">This day has not come yet. Please choose today or an earlier day.</p> : error ? <p className="note-bad">{error}</p> : null}
        {isFuture ? null : data.men.length ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" role="group" aria-label="Delivery man">
            {data.men.map((man) => (
              <button key={man.id} type="button" aria-pressed={man.id === shown?.id} onClick={() => setChosen(man.id)} className={cn('rounded-xl border p-4 text-left', man.id === shown?.id ? 'border-ironman-navy ring-1 ring-ironman-navy' : 'border-line')}>
                <span className="block font-bold" translate="no">{man.name}</span>
                {man.lastSeenAt || man.gapMinutes ? (
                  <span className="block text-sm text-muted">
                    <span className="block">{man.lastSeenAt ? `Last seen at ${clockText(man.lastSeenAt)}` : 'Not seen on this day'}</span>
                    {man.idleMinutes ? <span className="block">{`Stood without a visit: ${lengthText(man.idleMinutes)}`}</span> : null}
                    {man.gapMinutes ? <span className="block font-bold text-bad">{`No location: ${lengthText(man.gapMinutes)}`}</span> : null}
                  </span>
                ) : (
                  <span className="block text-sm text-muted">Nothing came on this day</span>
                )}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-muted">There is no delivery man yet.</p>
        )}
        {shown && !isFuture ? <Way key={shown.id + data.day} man={shown.id} day={data.day} minutes={data.rule.standingMinutes} /> : null}
      </section>

      <ChangeList changes={data.changes} />
    </div>
  )
}

/** One delivery man on one day: the map, and under it what happened in the order of the clock. */
function Way({ man, day, minutes }: { man: string; day: string; minutes: number }) {
  const [way, setWay] = useState<WayResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [stay, setStay] = useState<number | null>(null)

  const load = useCallback(async () => {
    try {
      setWay(await apiFetch<WayResponse>(`/admin/ways/${man}?day=${day}`))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The way could not be loaded.')
    }
  }, [man, day])
  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 60, day === today())

  if (!way) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={4} />
  if (!way.points.length && !way.gaps.length) return <p className="text-muted">{`There is nothing from ${dayText(day)}.`}</p>
  const rows: ({ at: string } & ({ stay: WayStay; number: number } | { gap: WayGap }))[] = [
    ...way.stays.map((one, index) => ({ at: one.from, stay: one, number: index + 1 })),
    ...way.gaps.map((gap) => ({ at: gap.from, gap }))
  ].sort((a, b) => a.at.localeCompare(b.at))

  return (
    <div className="space-y-4">
      <WayMap points={way.points} stays={way.stays} gaps={way.gaps} chosen={stay} onChoose={setStay} />
      <p className="text-sm text-muted">
        {way.points.length ? <span>The small dark blue dot is where he was last.</span> : null}{' '}
        {way.stays.length ? <span>{`The list shows where he stood for ${minutes} minutes or longer. Green is at a customer, red is without a visit.`}</span> : null}
      </p>
      {rows.length ? (
        <ol className="lines">
          {rows.map((row) =>
            'stay' in row ? (
              <li key={row.at} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <span className={cn('flex h-8 w-8 flex-none items-center justify-center rounded-full text-sm font-bold text-white', row.stay.visit ? 'bg-good' : 'bg-bad')} aria-hidden>
                  {row.number}
                </span>
                <span className="min-w-0 flex-1 basis-48">
                  <span className="block font-bold">{`Stood for ${lengthText(row.stay.minutes)}`}</span>
                  <span className="block text-sm text-muted">{`${clockText(row.stay.from)} to ${clockText(row.stay.until)}`}</span>
                  {row.stay.visit ? (
                    <span className="block text-sm">
                      <span>{row.stay.visit.kind === 'pickup' ? 'At a pickup:' : 'At a return:'}</span>{' '}
                      <Link className="link" href={officeOrderPage(row.stay.visit.orderId)}>{row.stay.visit.orderNumber}</Link>, <span>{row.stay.visit.area}</span>
                    </span>
                  ) : (
                    <span className="block text-sm text-bad">No visit there</span>
                  )}
                </span>
                <button type="button" className={cn(plainButton, 'min-h-11')} onClick={() => setStay(row.number - 1)}>
                  Show on the map
                </button>
              </li>
            ) : (
              <li key={`gap-${row.at}`} className="py-3">
                <span className="block font-bold text-bad">{`No location for ${lengthText(row.gap.minutes)}`}</span>
                <span className="block text-sm text-muted">{`${clockText(row.gap.from)} to ${clockText(row.gap.until)}`}</span>
                <span className="block text-sm">{reasons[row.gap.reason]}</span>
                {row.gap.reason === 'silent' ? <span className="block text-sm text-muted">No internet, the phone was off, or the app was closed.</span> : null}
              </li>
            )
          )}
        </ol>
      ) : (
        <p>He stood nowhere for long.</p>
      )}
    </div>
  )
}

type Change = Partial<WayRule>

function Rule({ rule, onSaved }: { rule: WayRule; onSaved: () => void }) {
  const mayChange = useRight('SHOP_NUMBERS')
  const [asking, setAsking] = useState<Change | null>(null)
  const hours = `${hourText(rule.from)} to ${hourText(rule.until)}`
  return (
    <section className={cn(card, 'space-y-4')} aria-label="Who sees the delivery men">
      <h2 className="heading">Who sees the delivery men</h2>
      <Switch label="Customers see the delivery man on the map" on={rule.customersSee} disabled={!mayChange} onChange={(customersSee) => setAsking({ customersSee })}>
        {rule.customersSee ? 'Only the customer he is on the way to, and only until he arrives.' : 'No customer sees him. You and the office still do.'}
      </Switch>
      <Switch label="Follow the delivery men during the working hours" on={rule.following} disabled={!mayChange} onChange={(following) => setAsking({ following })}>
        {rule.following ? `From ${hours}, also without a visit. They cannot switch it off here.` : 'The shop sees them only on the way to a customer.'}
      </Switch>
      {mayChange ? (
        <button type="button" className="btn-plain" onClick={() => setAsking({})}>
          Change the working hours
        </button>
      ) : (
        <p className="text-sm text-muted">Only the owner can change this.</p>
      )}
      {asking ? <RuleBox rule={rule} change={asking} onSaved={onSaved} onClose={() => setAsking(null)} /> : null}
    </section>
  )
}

function RuleBox({ rule, change, onSaved, onClose }: { rule: WayRule; change: Change; onSaved: () => void; onClose: () => void }) {
  const [from, setFrom] = useState(rule.from)
  const [until, setUntil] = useState(rule.until)
  const [minutes, setMinutes] = useState(String(rule.standingMinutes))
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()
  const isSwitch = change.customersSee ?? change.following
  const asksHours = change.customersSee === undefined && change.following !== false

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch<WaysResponse>('/admin/ways/rule', { method: 'PUT', body: { ...rule, ...change, from, until, standingMinutes: Number(minutes), reason: reason.trim() } })
      onSaved()
      onClose()
    }, 'Saved')
  }

  const title = change.customersSee !== undefined ? (change.customersSee ? 'Show the delivery man to customers' : 'Hide the delivery man from customers') : change.following !== undefined ? (change.following ? 'Follow the delivery men' : 'No longer follow the delivery men') : 'Working hours'
  return (
    <Dialog title={title} save={busy ? 'Saving…' : isSwitch === undefined ? 'Save' : isSwitch ? 'Switch on' : 'Switch off'} busy={busy} onSubmit={save} onClose={onClose}>
      {change.customersSee === true ? <p>From now on a customer sees on the map how the delivery man comes, from “On my way” until he arrives.</p> : null}
      {change.customersSee === false ? <p>From now on no customer sees the map, also not for the orders that are on the way now. You and the office still see it.</p> : null}
      {change.following === true ? (
        <>
          <p>In these hours every phone of a delivery man sends its location, also without a visit. If it stops, you and the office get a message.</p>
          <p>Android asks once on each phone for the permission, and shows a small note there while it runs. Please tell your delivery men about it before you switch it on.</p>
        </>
      ) : null}
      {change.following === false ? <p>From now on you see them only on the way to a customer. What is already there is deleted after 30 days.</p> : null}
      {asksHours ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Starts at">
              <input type="time" step={900} required className={inputStyle} value={from} onChange={(event) => setFrom(event.target.value)} />
            </Field>
            <Field label="Ends at" wrong={from && until && from >= until ? 'This has to be later than the beginning.' : undefined}>
              <input type="time" step={900} required className={inputStyle} value={until} onChange={(event) => setUntil(event.target.value)} />
            </Field>
          </div>
          <Field label="Show in the list who stands in one place for so many minutes">
            <input type="number" min={5} max={240} required inputMode="numeric" className={inputStyle} value={minutes} onChange={(event) => setMinutes(event.target.value)} />
          </Field>
        </>
      ) : null}
      <ReasonField value={reason} onChange={setReason} often={change.customersSee !== undefined ? (change.customersSee ? ['Customers ask for it'] : ['The owner has decided it']) : ['The owner has decided it', 'The working hours are different now']} />
    </Dialog>
  )
}
