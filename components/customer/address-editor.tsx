'use client'

import { FormEvent, useEffect, useState } from 'react'
import { useLocale } from 'next-intl'
import { AddressMapPicker } from '@/components/customer/address-map-picker'
import { Choice } from '@/components/ui/choice'
import { Dialog, Field, inputStyle, labelStyle } from '@/components/ui/form'
import { apiFetch, endpoints } from '@/lib/api'
import { useShop } from '@/lib/shop'
import { keepTyped, typedBefore } from '@/lib/typed'
import { useAction } from '@/lib/use-action'
import { latinDigits, localPhone } from '@/lib/utils'
import { say } from '@/lib/words/words'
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
  const text = [address.addressLine1, address.addressLine2, address.area, address.city, address.postalCode].filter(Boolean).join(', ')
  return text.replace(/\S{30}(?=\S)/g, '$&\u200b') // a word without an end may break there, or the page gets wider than the phone
}

/** The same on the page. What somebody has typed stays as it is, and only the area and the city have a Bangla name: "Shop 4" is a door and not our shop. */
export function AddressWords({ address }: { address: Parameters<typeof addressText>[0] }) {
  const typed = addressText({ ...address, area: '', city: '', postalCode: null })
  return (
    <>
      <span translate="no">{typed}</span>, <span>{addressText({ ...address, addressLine1: '', addressLine2: null })}</span>
    </>
  )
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

type Draft = Omit<AddressResponse, 'id' | 'area'>

export function AddressEditor({ address, first = false, path = '/users/me/addresses', onSaved, onClose }: AddressEditorProps) {
  const shop = useShop()
  const language = useLocale()
  // A new address that somebody has closed by mistake is still there the next time
  const place = `address ${address?.id ?? path}`
  const [before] = useState(() => typedBefore<{ draft: Draft; people: string }>(place))
  const [areas, setAreas] = useState<AreaResponse[] | null>(null)
  const [draft, setDraft] = useState<Draft>(
    before?.draft ?? address ?? { label: say(first ? 'Home' : 'Other', language), addressLine1: '', areaId: '', city: shop?.city ?? 'Dhaka', contactWay: 'message', people: [], defaultAddress: first }
  )
  const [people, setPeople] = useState(before?.people ?? draft.people.join(', '))
  const leave = () => {
    keepTyped(place, { draft, people })
    onClose()
  }
  const { busy, run } = useAction()
  /** The office writes it down for somebody else. */
  const forOther = path !== '/users/me/addresses'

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
      keepTyped(place, null)
      onClose()
    }, address ? 'Address updated' : 'Address added')
  }

  return (
    <Dialog title={address ? 'Change address' : 'Add an address'} save={busy ? 'Saving…' : 'Save address'} busy={busy || draft.areaId === OTHER} long keepsTyped onSubmit={save} onClose={leave}>
      <Field label="Address name">
        <input className={inputStyle} value={draft.label} maxLength={40} onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
      </Field>
      <Field label="Area">
        <select className={inputStyle} value={draft.areaId} onChange={(e) => setDraft({ ...draft, areaId: e.target.value })} required>
          <option value="">{areas ? (forOther ? 'Select the area' : 'Select your area') : 'Loading…'}</option>
          {areas?.map((area) => (
            <option key={area.id} value={area.id}>
              {area.name}
            </option>
          ))}
          <option value={OTHER}>{forOther ? 'The area is not listed' : 'My area is not listed'}</option>
        </select>
      </Field>
      {draft.areaId === OTHER ? (
        <p role="status" className="note-warn">
          {forOther ? 'We do not serve this area yet, so nothing can be booked for this address.' : 'Thank you for your interest. We do not serve your area yet, so please do not book with this address.'}
          {phone && !forOther ? (
            <>
              {' '}
              If you live close to one of our service areas, please call us:{' '}
              <a className="font-bold underline" href={`tel:${phone}`}>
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
          maxLength={200}
          onChange={(e) => setDraft({ ...draft, addressLine1: e.target.value })}
          autoComplete="address-line1"
          required
        />
      </Field>
      <Field label="Floor, flat, gate (optional)">
        <input
          className={inputStyle}
          value={draft.addressLine2 ?? ''}
          maxLength={200}
          onChange={(e) => setDraft({ ...draft, addressLine2: e.target.value })}
          autoComplete="address-line2"
        />
      </Field>
      <Choice
        label={forOther ? 'When we arrive at the door' : 'When we arrive at your door'}
        options={[['message', forOther ? 'Send a message' : 'Send me a message'], ['call', forOther ? 'Call' : 'Call me'], ['no_bell', 'Do not ring the bell']]}
        chosen={[draft.contactWay]}
        onChoose={(contactWay) => setDraft({ ...draft, contactWay })}
      />
      <Field label={forOther ? 'Who else may hand over or receive the clothes? (optional)' : 'Who else may hand over or receive your clothes? (optional)'}>
        <input
          className={inputStyle}
          value={people}
          maxLength={300}
          placeholder="Mina, the guard Karim"
          onChange={(e) => setPeople(e.target.value)}
        />
        <span className="mt-1 block text-xs text-muted">{forOther ? 'Enter names separated by commas. The delivery man sees them. These people can approve the count and pay for the customer.' : 'Enter names separated by commas. The delivery man will see them at your door. These people can approve the count and pay on your behalf.'}</span>
      </Field>
      <Field label="Postal code (optional)">
        <input className={inputStyle} inputMode="numeric" autoComplete="postal-code" placeholder="1229" pattern="[0-9]{4}" value={draft.postalCode ?? ''} onChange={(e) => setDraft({ ...draft, postalCode: latinDigits(e.target.value).replace(/\D/g, '').slice(0, 4) })} />
      </Field>
      <label className="tap-target flex items-center gap-3 font-bold">
        <input type="checkbox" checked={draft.defaultAddress} onChange={(e) => setDraft({ ...draft, defaultAddress: e.target.checked })} />
        Set as default address
      </label>
      <div>
        <p className={labelStyle}>{forOther ? 'Mark the gate on the map (optional)' : 'Mark your gate on the map (optional)'}</p>
        <div className="mt-1">
          <AddressMapPicker
            value={{ latitude: draft.latitude ?? null, longitude: draft.longitude ?? null }}
            onChange={({ latitude, longitude, resolvedAddress }) =>
              setDraft((current) => ({ ...current, latitude, longitude, addressLine1: current.addressLine1 || (resolvedAddress ?? '') }))
            }
            height={220}
            forOther={forOther}
          />
        </div>
      </div>
    </Dialog>
  )
}
