'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Dialog, Field, inputStyle, mainButton, plainButton, ReasonField } from '@/components/ui/form'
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

  useEffect(() => {
    apiFetch<ClothTypeResponse[]>('/admin/pricing/clothes').then(setTypes, (err) => setError(err instanceof Error ? err.message : 'The cloth types could not be loaded.'))
  }, [])

  if (!types) return error ? <p className="font-semibold text-ironman-red">{error}</p> : <TableSkeleton rows={6} />
  return (
    <section aria-label="Cloth types">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">
          A new cloth type can be booked as soon as it has a price.{' '}
          <button type="button" className="focus-ring min-h-11 rounded font-semibold text-ironman-red" onClick={onPrices}>
            To the prices
          </button>
        </p>
        <button type="button" className={mainButton} onClick={() => setOpen('new')}>
          Add a cloth type
        </button>
      </div>
      <ul className="mt-3 divide-y divide-ironman-navy-100 rounded-lg border border-ironman-navy-100 bg-white">
        {types.map((type) => (
          <li key={type.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <p className="font-bold text-ironman-navy">
              {type.name} <span className="font-normal text-gray-600">{type.nameBn}</span>
              {type.alwaysPhoto ? <span className="block text-sm font-normal text-gray-700">Always a photo before the work</span> : null}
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
    <Dialog title={type?.name ?? 'Add a cloth type'} save={busy ? 'Saving…' : 'Save'} busy={busy} onSubmit={save} onClose={onClose}>
      <Field label="Name in English">
        <input className={inputStyle} required maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field label="Name in Bangla">
        <input className={inputStyle} required maxLength={60} lang="bn" value={nameBn} onChange={(event) => setNameBn(event.target.value)} />
      </Field>
      <Field label="Place in the list, 1 stands first">
        <input type="number" inputMode="numeric" min={0} max={1000} required className={inputStyle} value={displayOrder} onChange={(event) => setDisplayOrder(event.target.value)} />
      </Field>
      <label className="tap-target flex items-center gap-3 text-ironman-navy">
        <input type="checkbox" className="h-5 w-5 accent-ironman-red" checked={alwaysPhoto} onChange={(event) => setAlwaysPhoto(event.target.checked)} />
        Delicate: always a photo before the work
      </label>
      <label className="tap-target flex items-center gap-3 text-ironman-navy">
        <input type="checkbox" className="h-5 w-5 accent-ironman-red" checked={offered} onChange={(event) => setOffered(event.target.checked)} />
        Customers can book it
      </label>
      <ReasonField value={reason} onChange={setReason} often={['Customers ask for it', 'Name corrected', 'We do not take it any more']} />
    </Dialog>
  )
}
