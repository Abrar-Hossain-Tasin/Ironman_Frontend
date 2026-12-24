'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ChangeList } from '@/components/ui/change-list'
import { Dialog, Field, inputStyle, mainButton, plainButton, ReasonField } from '@/components/ui/form'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { timeText } from '@/lib/days'
import { useAction } from '@/lib/use-action'
import type { AreasResponse } from '@/types'

const card = 'rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft'

type Area = AreasResponse['areas'][number]
type Window = AreasResponse['windows'][number]

/** Where the shop goes to, who goes there, and how many visits fit into each time. */
export function AdminAreas() {
  const [all, setAll] = useState<AreasResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [area, setArea] = useState<Area | 'new' | null>(null)
  const [window, setWindow] = useState<Window | null>(null)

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

  if (!all) return error ? <p className="font-semibold text-ironman-red">{error}</p> : <TableSkeleton rows={5} />
  const gone = (one: Area) => one.usualManId !== null && !all.men.some((man) => man.id === one.usualManId)
  return (
    <div className="space-y-6">
      <section className={card} aria-label="Areas">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ironman-navy">Areas</h2>
          <button type="button" className={mainButton} onClick={() => setArea('new')}>
            Add an area
          </button>
        </div>
        <p className="text-sm text-gray-600">Customers choose their area from this list. New visits go to the usual delivery man by themselves.</p>
        {all.areas.length === 0 ? <p className="mt-3 font-semibold text-ironman-red">No area yet, so nobody can book.</p> : null}
        <ul className="mt-3 divide-y divide-ironman-navy-100">
          {all.areas.map((one) => (
            <li key={one.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-bold text-ironman-navy">
                  {one.name} <span className="font-normal text-gray-600">{one.nameBn}</span>
                </p>
                <p className={gone(one) || !one.usualMan ? 'text-sm font-semibold text-yellow-800' : 'text-sm text-gray-700'}>
                  {!one.usualMan ? 'No usual delivery man: the office gives out each visit' : gone(one) ? `${one.usualMan} does not deliver any more. Please choose somebody else` : one.usualMan}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Badge label={one.served ? 'We come there' : 'Switched off'} tone={one.served ? 'green' : 'gray'} />
                <button type="button" className={plainButton} aria-label={`Change ${one.name}`} onClick={() => setArea(one)}>
                  Change
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={card} aria-label="Times">
        <h2 className="text-lg font-bold text-ironman-navy">Times</h2>
        <p className="text-sm text-gray-600">So many visits fit into each time on one day, pickups and returns together, for all delivery men.</p>
        <ul className="mt-3 divide-y divide-ironman-navy-100">
          {all.windows.map((one) => (
            <li key={one.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <p className="font-bold text-ironman-navy">
                {timeText(one)} <span className="font-normal text-gray-700">{one.offered ? `${one.visits} visits` : 'not offered'}</span>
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
      {window ? <OneWindow window={window} onSaved={(next) => (setAll(next), setWindow(null))} onClose={() => setWindow(null)} /> : null}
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
    }, 'Saved. It counts for new orders')
  }

  return (
    <Dialog title={area ? area.name : 'Add an area'} save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={save} onClose={onClose}>
      <Field label="Name in English">
        <input className={inputStyle} required maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field label="Name in Bangla">
        <input className={inputStyle} required maxLength={60} lang="bn" value={nameBn} onChange={(event) => setNameBn(event.target.value)} />
      </Field>
      <Field label="Usual delivery man">
        <select className={inputStyle} value={man} onChange={(event) => setMan(event.target.value)}>
          <option value="">Nobody, the office gives out each visit</option>
          {men.map((one) => (
            <option key={one.id} value={one.id}>
              {one.name}
            </option>
          ))}
        </select>
      </Field>
      <label className="tap-target flex items-center gap-3 text-ironman-navy">
        <input type="checkbox" className="h-5 w-5 accent-ironman-red" checked={served} onChange={(event) => setServed(event.target.checked)} />
        We come there
      </label>
      <p className="text-sm text-gray-600">Visits that are planned already stay as they are.</p>
      <ReasonField value={reason} onChange={setReason} often={['New area', 'Another delivery man', 'Too far away']} />
    </Dialog>
  )
}

function OneWindow({ window, onSaved, onClose }: SavedProps & { window: Window }) {
  const [visits, setVisits] = useState(String(window.visits))
  const [offered, setOffered] = useState(window.offered)
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onSaved(await apiFetch<AreasResponse>(`/admin/windows/${window.id}`, { method: 'PUT', body: { visits: Number(visits), offered, reason: reason.trim() } }))
    }, 'Saved. It counts for new orders')
  }

  return (
    <Dialog title={timeText(window)} save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={save} onClose={onClose}>
      <Field label="Visits that fit on one day">
        <input type="number" inputMode="numeric" min={1} max={1000} required className={inputStyle} value={visits} onChange={(event) => setVisits(event.target.value)} />
      </Field>
      <label className="tap-target flex items-center gap-3 text-ironman-navy">
        <input type="checkbox" className="h-5 w-5 accent-ironman-red" checked={offered} onChange={(event) => setOffered(event.target.checked)} />
        Customers can choose this time
      </label>
      <ReasonField value={reason} onChange={setReason} often={['One man more', 'One man less', 'Too much traffic']} />
    </Dialog>
  )
}
