'use client'

import { FormEvent, useEffect, useState } from 'react'
import { AddressMapPicker } from '@/components/customer/address-map-picker'
import { Dialog, Field, inputStyle, labelStyle } from '@/components/ui/form'
import { apiFetch, endpoints } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import type { AddressResponse, AreaResponse } from '@/types'

type AddressEditorProps = {
  /** Empty: a new one. */
  address?: AddressResponse
  /** The first address is always the usual one. */
  first?: boolean
  onSaved: (address: AddressResponse) => void
  onClose: () => void
}

export function addressText(address: Pick<AddressResponse, 'addressLine1' | 'addressLine2' | 'area' | 'city' | 'postalCode'>) {
  return [address.addressLine1, address.addressLine2, address.area, address.city, address.postalCode].filter(Boolean).join(', ')
}

/** What the backend wants to know of an address. */
export function addressBody(address: Omit<AddressResponse, 'id' | 'area'>) {
  return {
    label: address.label.trim() || 'Home',
    addressLine1: address.addressLine1.trim(),
    addressLine2: address.addressLine2?.trim() || null,
    areaId: address.areaId,
    city: address.city,
    postalCode: address.postalCode?.trim() || null,
    latitude: address.latitude ?? null,
    longitude: address.longitude ?? null,
    contactWay: address.contactWay,
    people: address.people,
    defaultAddress: address.defaultAddress
  }
}

export function AddressEditor({ address, first = false, onSaved, onClose }: AddressEditorProps) {
  const [areas, setAreas] = useState<AreaResponse[] | null>(null)
  const [draft, setDraft] = useState<Omit<AddressResponse, 'id' | 'area'>>(
    address ?? { label: first ? 'Home' : 'Other', addressLine1: '', areaId: '', city: 'Dhaka', contactWay: 'message', people: [], defaultAddress: first }
  )
  const { busy, run } = useAction()

  useEffect(() => {
    apiFetch<AreaResponse[]>(endpoints.areas)
      .then(setAreas)
      .catch(() => setAreas([]))
  }, [])

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const path = address ? `/users/me/addresses/${address.id}` : '/users/me/addresses'
      onSaved(await apiFetch<AddressResponse>(path, { method: address ? 'PUT' : 'POST', body: addressBody(draft) }))
      onClose()
    }, address ? 'Address changed' : 'Address added')
  }

  return (
    <Dialog title={address ? 'Change address' : 'Add an address'} save={busy ? 'Saving…' : 'Save address'} busy={busy} onSubmit={save} onClose={onClose}>
      <Field label="Name of this address">
        <input className={inputStyle} value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
      </Field>
      <Field label="Area">
        <select className={inputStyle} value={draft.areaId} onChange={(e) => setDraft({ ...draft, areaId: e.target.value })} required>
          <option value="">{areas ? 'Choose your area' : 'Loading…'}</option>
          {areas?.map((area) => (
            <option key={area.id} value={area.id}>
              {area.name}
            </option>
          ))}
        </select>
        <span className="mt-1 block text-xs text-gray-600">Your area is not in the list? Then we do not come there yet.</span>
      </Field>
      <Field label="House, road, block">
        <input
          className={inputStyle}
          value={draft.addressLine1}
          onChange={(e) => setDraft({ ...draft, addressLine1: e.target.value })}
          autoComplete="address-line1"
          required
        />
      </Field>
      <Field label="Floor, flat, gate (optional)">
        <input
          className={inputStyle}
          value={draft.addressLine2 ?? ''}
          onChange={(e) => setDraft({ ...draft, addressLine2: e.target.value })}
          autoComplete="address-line2"
        />
      </Field>
      <Field label="Postal code (optional)">
        <input className={inputStyle} value={draft.postalCode ?? ''} onChange={(e) => setDraft({ ...draft, postalCode: e.target.value })} />
      </Field>
      <label className="tap-target flex items-center gap-2 text-sm text-ironman-navy">
        <input
          type="checkbox"
          checked={draft.defaultAddress}
          onChange={(e) => setDraft({ ...draft, defaultAddress: e.target.checked })}
          className="h-5 w-5 accent-ironman-red"
        />
        My usual address
      </label>
      <div>
        <p className={labelStyle}>Your gate on the map (optional)</p>
        <div className="mt-1">
          <AddressMapPicker
            value={{ latitude: draft.latitude ?? null, longitude: draft.longitude ?? null }}
            onChange={({ latitude, longitude, resolvedAddress }) =>
              setDraft((current) => ({ ...current, latitude, longitude, addressLine1: current.addressLine1 || (resolvedAddress ?? '') }))
            }
            height={220}
          />
        </div>
      </div>
    </Dialog>
  )
}
