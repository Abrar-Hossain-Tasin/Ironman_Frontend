'use client'

import { FormEvent, useEffect, useState } from 'react'
import { AddressMapPicker } from '@/components/customer/address-map-picker'
import { Choice } from '@/components/ui/choice'
import { Dialog, Field, inputStyle, labelStyle } from '@/components/ui/form'
import { apiFetch, endpoints } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import { localPhone } from '@/lib/utils'
import type { AddressResponse, AreaResponse, ShopNumbersResponse } from '@/types'

type AddressEditorProps = {
  /** Empty: a new one. */
  address?: AddressResponse
  /** The first address is always the usual one. */
  first?: boolean
  /** Where a new address belongs. Without it to the person who is signed in. */
  path?: string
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

const OTHER = 'other'

export function AddressEditor({ address, first = false, path = '/users/me/addresses', onSaved, onClose }: AddressEditorProps) {
  const [areas, setAreas] = useState<AreaResponse[] | null>(null)
  const [draft, setDraft] = useState<Omit<AddressResponse, 'id' | 'area'>>(
    address ?? { label: first ? 'Home' : 'Other', addressLine1: '', areaId: '', city: 'Dhaka', contactWay: 'message', people: [], defaultAddress: first }
  )
  const [people, setPeople] = useState(draft.people.join(', '))
  const { busy, run } = useAction()

  const [phone, setPhone] = useState<string | null>(null)

  useEffect(() => {
    apiFetch<ShopNumbersResponse>(endpoints.shopNumbers).then((numbers) => setPhone(numbers.shopPhone), () => {})
    apiFetch<AreaResponse[]>(endpoints.areas)
      .then(setAreas)
      .catch(() => setAreas([]))
  }, [])

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onSaved(await apiFetch<AddressResponse>(address ? `${path}/${address.id}` : path, { method: address ? 'PUT' : 'POST', body: addressBody({ ...draft, people: people.split(/[,،;\n]/).map((name) => name.trim()).filter(Boolean) }) }))
      onClose()
    }, address ? 'Address changed' : 'Address added')
  }

  return (
    <Dialog title={address ? 'Change address' : 'Add an address'} save={busy ? 'Saving…' : 'Save address'} busy={busy || draft.areaId === OTHER} onSubmit={save} onClose={onClose}>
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
          <option value={OTHER}>My area is not in this list</option>
        </select>
      </Field>
      {draft.areaId === OTHER ? (
        <p role="status" className="rounded-lg bg-yellow-50 px-3 py-3 text-yellow-900">
          Thank you for asking. We do not come to your area yet, so please do not book with this address.
          {phone ? (
            <>
              {' '}
              If you live at the edge of one of our areas, please call us:{' '}
              <a className="focus-ring font-bold underline" href={`tel:${phone}`}>
                {localPhone(phone)}
              </a>
            </>
          ) : null}
        </p>
      ) : null}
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
      <Choice
        label="When we stand at your door"
        options={[['message', 'Send a message'], ['call', 'Call me'], ['no_bell', 'Do not ring the bell']]}
        chosen={[draft.contactWay]}
        onChoose={(contactWay) => setDraft({ ...draft, contactWay })}
      />
      <Field label="Who else may give and take the clothes? (optional)">
        <input
          className={inputStyle}
          value={people}
          maxLength={300}
          placeholder="Mina, the guard Karim"
          onChange={(e) => setPeople(e.target.value)}
        />
        <span className="mt-1 block text-xs text-gray-600">Names, with a comma between them. The delivery man sees them at your door. They can say yes to the count and pay for you.</span>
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
