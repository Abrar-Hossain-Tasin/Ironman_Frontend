'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ChangeList } from '@/components/ui/change-list'
import { Choice } from '@/components/ui/choice'
import { DateInput } from '@/components/ui/date-input'
import { Dialog, Field, inputStyle, plainButton, ReasonField } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Sure } from '@/components/ui/sure'
import { apiFetch } from '@/lib/api'
import { dayText } from '@/lib/days'
import { pieces } from '@/lib/orders'
import { useAction } from '@/lib/use-action'
import { useRefresh } from '@/lib/use-refresh'
import { cn } from '@/lib/utils'
import type { LimitsResponse } from '@/types'

const card = 'card p-5'
const weekdays: [string, string][] = [['none', 'Open every day'], ['5', 'Friday'], ['6', 'Saturday'], ['0', 'Sunday'], ['1', 'Monday'], ['2', 'Tuesday'], ['3', 'Wednesday'], ['4', 'Thursday']]
const often = ['Ironers are away', 'A machine is broken', 'Too much work', 'Holiday']

const hoursText = (hours: number) => (hours === 1 ? '1 hour' : `${hours} hours`)
/** The longest one still fits between the first pickup and the last return of a day. */
const MOST_HOURS = 8

type Day = LimitsResponse['days'][number]
type Open = { day: Day | null } | { service: LimitsResponse['services'][number] } | 'usual'

/** How much the shop can finish. Customers book only what still fits, and what is promised already stays promised. */
export function Limits() {
  const [limits, setLimits] = useState<LimitsResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [all, setAll] = useState(false)
  const [open, setOpen] = useState<Open | null>(null)

  const load = useCallback(async () => {
    try {
      setLimits(await apiFetch<LimitsResponse>('/shop/limits'))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The limits could not be loaded.')
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])
  useRefresh(load, 60, !open)

  if (!limits) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={6} />

  const save = (next: LimitsResponse) => {
    setLimits(next)
    setOpen(null)
  }
  return (
    <div className="space-y-5">
      <section className={card} aria-label="Pieces for each day">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="heading">Clothes that go back to customers, day by day</h2>
          <button type="button" className={plainButton} onClick={() => setOpen({ day: null })}>
            Another day
          </button>
        </div>
        <ul className="lines mt-2">
          {limits.days.slice(0, all ? undefined : 8).map((day) => {
            const over = day.open && day.pieces > day.limit
            return (
              <li key={day.day}>
                <button type="button" className="tap-target flex w-full items-center justify-between gap-3 py-2 text-left" onClick={() => setOpen({ day })} aria-label={`Change ${dayText(day.day)}`}>
                  <span>
                    <strong>{dayText(day.day)}</strong>
                    <span className="block text-sm text-muted">{day.visits === 1 ? '1 visit' : `${day.visits} visits`}</span>
                    {day.sameDay ? <span className="block text-sm text-muted">{pieces(day.sameDay)} for the same day</span> : null}
                  </span>
                  <span className={cn('text-right', (over || (!day.open && day.visits > 0)) && 'font-bold text-bad')}>
                    {/* A sentence of its own, so that the line below does not get into the middle of it */}
                    <span className="block">{day.open ? `${day.pieces} of ${day.limit}` : `Closed day${day.note ? `, ${day.note}` : ''}`}</span>
                    {over ? <span className="block text-sm">{day.pieces - day.limit} too many</span> : null}
                    {!day.open && day.visits > 0 ? <span className="block text-sm">The office has to move the visits</span> : null}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        {all ? null : (
          <button type="button" className="btn-text" onClick={() => setAll(true)}>
            All days
          </button>
        )}
      </section>

      <section className={card} aria-label="Usual">
        <p>
          Usually <strong>{limits.usualLimit} pieces</strong> a day. Weekly day off: <strong>{limits.weeklyDayOff === null ? 'none' : weekdays.find(([value]) => value === String(limits.weeklyDayOff))?.[1]}</strong>
        </p>
        <p className="mt-1">{limits.sameDayOn ? <span>Of these, up to {pieces(limits.sameDayPieces)} can come back on the day of the pickup.</span> : <span className="text-muted">Customers cannot book the same day now. The accounts admin or the owner can switch it on.</span>}</p>
        <button type="button" className={`${plainButton} mt-3`} onClick={() => setOpen('usual')}>
          Change what is usual
        </button>
      </section>

      <section className={card} aria-label="Days for each service">
        <h2 className="heading">Time that the work needs</h2>
        <ul className="lines mt-2">
          {limits.services.map((service) => (
            <li key={service.id}>
              <button type="button" className="tap-target flex w-full items-center justify-between gap-3 py-2 text-left" onClick={() => setOpen({ service })} aria-label={`Change ${service.name}`}>
                <strong>{service.name}</strong>
                <span className="text-right">
                  <span className="block">{service.days === 1 ? '1 day' : `${service.days} days`}</span>
                  <span className="block text-sm text-muted">{service.sameDayHours ? `Same day: ${hoursText(service.sameDayHours)}` : 'Never on the same day'}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <ChangeList changes={limits.changes} />
      {open === 'usual' ? <Usual limits={limits} onSaved={save} onClose={() => setOpen(null)} /> : null}
      {open && open !== 'usual' && 'day' in open ? <OneDay day={open.day} usual={limits.usualLimit} onSaved={save} onClose={() => setOpen(null)} /> : null}
      {open && open !== 'usual' && 'service' in open ? <OneService service={open.service} onSaved={save} onClose={() => setOpen(null)} /> : null}
    </div>
  )
}

type DialogProps = { onSaved: (limits: LimitsResponse) => void; onClose: () => void }

function OneDay({ day, usual, onSaved, onClose }: DialogProps & { day: Day | null; usual: number }) {
  const [date, setDate] = useState(day?.day ?? '')
  const [isOpen, setIsOpen] = useState(day?.open ?? false)
  const [limit, setLimit] = useState(String(day?.limit ?? usual))
  const [note, setNote] = useState(day?.note ?? '')
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onSaved(await apiFetch<LimitsResponse>(`/shop/limits/days/${date}`, { method: 'PUT', body: { open: isOpen, limit: Number(limit), note: note.trim() || null, reason: reason.trim() } }))
    }, 'Saved. It counts at once')
  }

  return (
    <Dialog title={day ? dayText(day.day) : 'Another day'} save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={save} onClose={onClose}>
      {day ? (
        <p>{pieces(day.pieces)} are promised for this day already. They stay, also with a smaller number. If that is too many, the office hears it.</p>
      ) : (
        <Field label="Day">
          <DateInput required className="mt-1.5" value={date} onChange={(event) => setDate(event.target.value)} />
        </Field>
      )}
      <Choice label="Is the shop open?" options={[['open', 'Open'], ['closed', 'Closed day']]} chosen={[isOpen ? 'open' : 'closed']} onChoose={(choice) => setIsOpen(choice === 'open')} />
      {isOpen ? (
        <Field label="So many pieces can come back">
          <input type="number" inputMode="numeric" min={0} max={100000} required className={`${inputStyle} text-xl font-bold`} value={limit} onChange={(event) => setLimit(event.target.value)} />
        </Field>
      ) : (
        <Field label="What customers read, for example Eid (optional)">
          <input className={inputStyle} maxLength={60} value={note} onChange={(event) => setNote(event.target.value)} />
        </Field>
      )}
      {isOpen && Number(limit) === usual ? null : (
        <button
          type="button"
          className={plainButton}
          onClick={() => {
            setIsOpen(true)
            setLimit(String(usual))
            setReason('Back to normal')
          }}
        >
          Back to normal: open, {pieces(usual)}
        </button>
      )}
      {isOpen ? limit !== '' && (Number(limit) === 0 || Number(limit) < (day?.pieces ?? 0) || Number(limit) > 3 * usual) ? <Sure key={limit}>{Number(limit) === 0 ? 'Yes, 0 is right. Nobody can book this day.' : Number(limit) < (day?.pieces ?? 0) ? `Yes, ${limit} is right, although ${(day?.pieces ?? 0)} are promised already.` : `Yes, ${limit} is right. Usually it is ${usual}.`}</Sure> : null : null}
      <ReasonField value={reason} onChange={setReason} often={reason === 'Back to normal' ? [...often, reason] : often} />
    </Dialog>
  )
}

function Usual({ limits, onSaved, onClose }: DialogProps & { limits: LimitsResponse }) {
  const [limit, setLimit] = useState(String(limits.usualLimit))
  const [sameDayPieces, setSameDayPieces] = useState(String(limits.sameDayPieces))
  const [dayOff, setDayOff] = useState(limits.weeklyDayOff === null ? 'none' : String(limits.weeklyDayOff))
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()
  const isOnlySameDay = Number(limit) === limits.usualLimit && (dayOff === 'none' ? null : Number(dayOff)) === limits.weeklyDayOff

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onSaved(await apiFetch<LimitsResponse>('/shop/limits/usual', { method: 'PUT', body: { limit: Number(limit), sameDayPieces: Number(sameDayPieces), weeklyDayOff: dayOff === 'none' ? null : Number(dayOff), reason: reason.trim() } }))
    }, isOnlySameDay ? 'Saved. It counts at once' : 'Saved. It counts from tomorrow on')
  }

  return (
    <Dialog title="What is usual" save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={save} onClose={onClose}>
      <p>For every day from tomorrow on that nobody has changed on its own. Days that have visits already stay open.</p>
      <Field label="Pieces a day">
        <input type="number" inputMode="numeric" min={1} max={100000} required className={`${inputStyle} text-xl font-bold`} value={limit} onChange={(event) => setLimit(event.target.value)} />
      </Field>
      {Number(limit) > 3 * limits.usualLimit || (limit !== '' && Number(limit) * 3 < limits.usualLimit) ? <Sure key={limit}>{`Yes, ${limit} is right. Until now it is ${limits.usualLimit}.`}</Sure> : null}
      <Field label="Of these, so many can come back on the day of the pickup">
        <input type="number" inputMode="numeric" min={0} max={Number(limit) || 0} required className={`${inputStyle} text-xl font-bold`} value={sameDayPieces} onChange={(event) => setSameDayPieces(event.target.value)} />
      </Field>
      <p className="text-sm text-muted">This one counts at once, also for today. With 0 nobody can book the same day.</p>
      <Choice label="Weekly day off" options={weekdays} chosen={[dayOff]} onChoose={setDayOff} />
      <ReasonField value={reason} onChange={setReason} often={['More people', 'Fewer people', 'Measured last week']} />
    </Dialog>
  )
}

function OneService({ service, onSaved, onClose }: DialogProps & { service: LimitsResponse['services'][number] }) {
  const [days, setDays] = useState(String(service.days))
  const [hours, setHours] = useState(String(service.sameDayHours ?? 0))
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onSaved(await apiFetch<LimitsResponse>(`/shop/limits/services/${service.id}`, { method: 'PUT', body: { days: Number(days), sameDayHours: Number(hours), reason: reason.trim() } }))
    }, 'Saved. This applies to new orders')
  }

  return (
    <Dialog title={service.name} save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={save} onClose={onClose}>
      <p>From the pickup until the clothes can come back. In a mixed order the longest one counts. Orders that are booked keep their day. If it takes longer now, the office hears which ones these are.</p>
      <Field label="Days">
        <input type="number" inputMode="numeric" min={1} max={30} required className={`${inputStyle} text-xl font-bold`} value={days} onChange={(event) => setDays(event.target.value)} />
      </Field>
      <Field label="Back on the day of the pickup, for a higher price">
        <select className={`${inputStyle} text-lg`} value={hours} onChange={(event) => setHours(event.target.value)}>
          <option value="0">Never</option>
          {Array.from({ length: MOST_HOURS }, (_, index) => index + 1).map((count) => (
            <option key={count} value={count}>
              {count === 1 ? '1 hour after the pickup' : `${count} hours after the pickup`}
            </option>
          ))}
        </select>
      </Field>
      <ReasonField value={reason} onChange={setReason} often={['A machine is broken', 'Too much work', 'We are faster now']} />
    </Dialog>
  )
}
