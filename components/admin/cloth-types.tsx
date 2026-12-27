'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Dialog, Field, inputStyle, mainButton, plainButton, ReasonField } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/status-badge'
import { apiFetch } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import type { ClothTypeResponse } from '@/types'

/** What the shop takes. Without a price nobody can book it. */
export function ClothTypes({ onPrices }: { onPrices: () => void }) {
  const [types, setTypes] = useState<ClothTypeResponse[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<ClothTypeResponse | 'new' | null>(null)

  const load = useCallback(() => apiFetch<ClothTypeResponse[]>('/admin/pricing/clothes').then(setTypes, (err) => setError(err instanceof Error ? err.message : 'The clothing types could not be loaded.')), [])
  useEffect(() => {
    void load()
  }, [load])

  if (!types) return error ? <LoadError text={error} onRetry={load} /> : <TableSkeleton rows={6} />
  return (
    <section aria-label="Clothing types">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          A new cloth type can be booked as soon as it has a price.{' '}
          <button type="button" className="btn-text" onClick={onPrices}>
            To the prices
          </button>
        </p>
        <button type="button" className={mainButton} onClick={() => setOpen('new')}>
          Add a clothing type
        </button>
      </div>
      <ul className="card lines mt-3">
        {types.map((type) => (
          <li key={type.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <p className="font-bold">
              {type.name} <span className="font-normal text-muted">{type.nameBn}</span>
              {type.alwaysPhoto ? <span className="block text-sm font-normal text-muted">Photo always required before the work</span> : null}
            </p>
            <div className="flex items-center gap-3">
              {type.offered ? null : <Badge label="Not offered" tone="gray" />}
              <button type="button" className={plainButton} aria-label={`Change ${type.name}`} onClick={() => setOpen(type)}>
                Change
              </button>
            </div>
          </li>
        ))}
      </ul>
      {open ? <OneType type={open === 'new' ? null : open} place={types.length + 1} onSaved={(next) => (setTypes(next), setOpen(null))} onClose={() => setOpen(null)} /> : null}
    </section>
  )
}

function OneType({ type, place, onSaved, onClose }: { type: ClothTypeResponse | null; place: number; onSaved: (types: ClothTypeResponse[]) => void; onClose: () => void }) {
  const [name, setName] = useState(type?.name ?? '')
  const [nameBn, setNameBn] = useState(type?.nameBn ?? '')
  const [alwaysPhoto, setAlwaysPhoto] = useState(type?.alwaysPhoto ?? false)
  const [offered, setOffered] = useState(type?.offered ?? true)
  const [displayOrder, setDisplayOrder] = useState(String(type?.displayOrder ?? place))
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const body = { name: name.trim(), nameBn: nameBn.trim(), alwaysPhoto, offered, displayOrder: Number(displayOrder), reason: reason.trim() }
      onSaved(await apiFetch<ClothTypeResponse[]>(type ? `/admin/pricing/clothes/${type.id}` : '/admin/pricing/clothes', { method: type ? 'PUT' : 'POST', body }))
    }, type ? 'Saved' : 'Added. Now give it a price')
  }

  return (
    <Dialog title={type?.name ?? 'Add a clothing type'} save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={save} onClose={onClose}>
      <Field label="Name in English">
        <input className={inputStyle} required maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field label="Name in Bangla">
        <input className={inputStyle} required maxLength={60} lang="bn" value={nameBn} onChange={(event) => setNameBn(event.target.value)} />
      </Field>
      <Field label="Position in the list (1 is first)">
        <input type="number" inputMode="numeric" min={0} max={1000} required className={inputStyle} value={displayOrder} onChange={(event) => setDisplayOrder(event.target.value)} />
      </Field>
      <label className="tap-target flex items-center gap-3">
        <input type="checkbox" checked={alwaysPhoto} onChange={(event) => setAlwaysPhoto(event.target.checked)} />
        Delicate: photo always required before the work
      </label>
      <label className="tap-target flex items-center gap-3">
        <input type="checkbox" checked={offered} onChange={(event) => setOffered(event.target.checked)} />
        Customers can book it
      </label>
      <ReasonField value={reason} onChange={setReason} often={['Customers ask for it', 'Name corrected', 'No longer accepted']} />
    </Dialog>
  )
}
