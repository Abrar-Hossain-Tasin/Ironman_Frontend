'use client'

import { Plus } from 'lucide-react'
import { AddressWords } from '@/components/customer/address-editor'
import type { AddressResponse } from '@/types'

type AddressChoiceProps = {
  title: string
  addresses: AddressResponse[]
  selectedId: string
  onSelect: (id: string) => void
  /** Without it no new address can be written here. */
  onAdd?: () => void
}

export function AddressChoice({ title, addresses, selectedId, onSelect, onAdd }: AddressChoiceProps) {
  return (
    <fieldset>
      <legend className="heading">{title}</legend>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        {addresses.map((address) => (
          <button key={address.id} type="button" aria-pressed={selectedId === address.id} onClick={() => onSelect(address.id)} className="option">
            <span className="block font-bold">{address.label}</span>
            <span className="mt-1 block text-sm text-muted"><AddressWords address={address} /></span>
          </button>
        ))}
        {onAdd ? (
          <button type="button" onClick={onAdd} className="btn-plain min-h-16">
            <Plus className="h-5 w-5" aria-hidden />
            {addresses.length ? 'Another address' : 'Add an address'}
          </button>
        ) : null}
      </div>
    </fieldset>
  )
}
