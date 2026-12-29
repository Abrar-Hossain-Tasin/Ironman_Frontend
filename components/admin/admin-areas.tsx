'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ChangeList } from '@/components/ui/change-list'
import { Dialog, Field, inputStyle, mainButton, plainButton, ReasonField } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { timeText } from '@/lib/days'
import { useAction } from '@/lib/use-action'
import type { AreasResponse } from '@/types'

const card = 'card p-5 sm:p-6'

type Area = AreasResponse['areas'][number]
type Window = AreasResponse['windows'][number]

/** Where the shop goes to, who goes there, and how many visits fit into each time. */
export function AdminAreas() {
  const [all, setAll] = useState<AreasResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [area, setArea] = useState<Area | 'new' | null>(null)
  const [window, setWindow] = useState<Window | 'new' | null>(null)

  const load = useCallback(async () => {
    try {
      setAll(await apiFetch<AreasResponse>('/admin/areas'))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The areas could not be loaded.')
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  if (!all) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={5} />
  const gone = (one: Area) => one.usualManId !== null && !all.men.some((man) => man.id === one.usualManId)
  return (
    <div className="space-y-6">
      <section className={card} aria-label="Areas">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="heading">Areas</h2>
          <button type="button" className={mainButton} onClick={() => setArea('new')}>
            Add an area
          </button>
        </div>
        <p className="mt-2 text-sm text-muted">Customers choose their area from this list. New visits are assigned to the regular delivery man automatically.</p>
        {all.areas.length === 0 ? <p className="mt-3 font-bold text-bad">No areas have been added yet, so customers cannot book.</p> : null}
        <ul className="lines mt-3">
          {all.areas.map((one) => (
            <li key={one.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-bold" translate="no">
                  {one.name} <span className="font-normal text-muted">{one.nameBn}</span>
                </p>
                <p className={gone(one) || !one.usualMan ? 'text-sm font-bold text-warn' : 'text-sm text-muted'}>
                  {!one.usualMan ? 'No regular delivery man; the office assigns each visit' : gone(one) ? `${one.usualMan} no longer delivers. Please choose someone else` : one.usualMan}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Badge label={one.served ? 'Service available' : 'Switched off'} tone={one.served ? 'green' : 'gray'} />
                <button type="button" className={plainButton} aria-label={`Change ${one.name}`} onClick={() => setArea(one)}>
                  Change
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={card} aria-label="Times">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="heading">Times</h2>
          <button type="button" className={mainButton} onClick={() => setWindow('new')}>
            Add a time
          </button>
        </div>
        <p className="text-sm text-muted">The number of visits, pickups and returns combined, that all delivery men can handle per time slot each day.</p>
        <ul className="lines mt-3">
          {all.windows.map((one) => (
            <li key={one.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <p className="font-bold">
                {timeText(one)} <span className="font-normal">{one.offered ? `${one.visits} visits` : 'not offered'}</span>
              </p>
              <button type="button" className={plainButton} aria-label={`Change ${timeText(one)}`} onClick={() => setWindow(one)}>
                Change
              </button>
            </li>
          ))}
        </ul>
      </section>

      <ChangeList changes={all.changes} />
      {area ? <OneArea area={area === 'new' ? null : area} men={all.men} place={all.areas.length + 1} onSaved={(next) => (setAll(next), setArea(null))} onClose={() => setArea(null)} /> : null}
      {window ? <OneWindow window={window === 'new' ? null : window} onSaved={(next) => (setAll(next), setWindow(null))} onClose={() => setWindow(null)} /> : null}
    </div>
  )
}

type SavedProps = { onSaved: (all: AreasResponse) => void; onClose: () => void }

function OneArea({ area, men, place, onSaved, onClose }: SavedProps & { area: Area | null; men: AreasResponse['men']; place: number }) {
  const [name, setName] = useState(area?.name ?? '')
  const [nameBn, setNameBn] = useState(area?.nameBn ?? '')
  const [man, setMan] = useState(men.some((one) => one.id === area?.usualManId) ? area!.usualManId! : '')
  const [served, setServed] = useState(area?.served ?? true)
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const body = { name: name.trim(), nameBn: nameBn.trim(), usualDeliveryManId: man || null, served, displayOrder: area?.displayOrder ?? place, reason: reason.trim() }
      onSaved(await apiFetch<AreasResponse>(area ? `/admin/areas/${area.id}` : '/admin/areas', { method: area ? 'PUT' : 'POST', body }))
    }, 'Saved. This applies to new orders')
  }

  return (
    <Dialog title={area ? area.name : 'Add an area'} save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={save} onClose={onClose}>
      <Field label="Name in English">
        <input className={inputStyle} required maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field label="Name in Bangla">
        <input className={inputStyle} required maxLength={60} lang="bn" value={nameBn} onChange={(event) => setNameBn(event.target.value)} />
      </Field>
      <Field label="Regular delivery man">
        <select className={inputStyle} value={man} onChange={(event) => setMan(event.target.value)}>
          <option value="">None, the office assigns each visit</option>
          {men.map((one) => (
            <option key={one.id} value={one.id}>
              {one.name}
            </option>
          ))}
        </select>
      </Field>
      <label className="tap-target flex items-center gap-3">
        <input type="checkbox" checked={served} onChange={(event) => setServed(event.target.checked)} />
        Service available
      </label>
      <p className="text-sm text-muted">Visits already scheduled will not change.</p>
      <ReasonField value={reason} onChange={setReason} often={area ? ['Another delivery man', 'Too far away', 'We serve it again'] : ['New area']} />
    </Dialog>
  )
}

function OneWindow({ window, onSaved, onClose }: SavedProps & { window: Window | null }) {
  const [startsAt, setStartsAt] = useState(window?.startsAt.slice(0, 5) ?? '')
  const [endsAt, setEndsAt] = useState(window?.endsAt.slice(0, 5) ?? '')
  const [visits, setVisits] = useState(String(window?.visits ?? 10))
  const [offered, setOffered] = useState(window?.offered ?? true)
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onSaved(await apiFetch<AreasResponse>(window ? `/admin/windows/${window.id}` : '/admin/windows', { method: window ? 'PUT' : 'POST', body: { startsAt, endsAt, visits: Number(visits), offered, reason: reason.trim() } }))
    }, 'Saved. This applies to new orders')
  }

  return (
    <Dialog title={window ? timeText(window) : 'Add a time'} save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={save} onClose={onClose}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Starts at">
          <input type="time" step={900} required className={inputStyle} value={startsAt} onChange={(event) => setStartsAt(event.target.value)} />
        </Field>
        <Field label="Ends at">
          <input type="time" step={900} required className={inputStyle} value={endsAt} onChange={(event) => setEndsAt(event.target.value)} />
        </Field>
      </div>
      {window ? <p className="text-sm text-muted">Visits that are booked keep their old time. New hours count for new orders.</p> : null}
      <Field label="Visits per day">
        <input type="number" inputMode="numeric" min={1} max={1000} required className={inputStyle} value={visits} onChange={(event) => setVisits(event.target.value)} />
      </Field>
      <label className="tap-target flex items-center gap-3">
        <input type="checkbox" checked={offered} onChange={(event) => setOffered(event.target.checked)} />
        Customers can choose this time
      </label>
      <ReasonField value={reason} onChange={setReason} often={['One more delivery man', 'One fewer delivery man', 'Heavy traffic', 'New opening hours']} />
    </Dialog>
  )
}
