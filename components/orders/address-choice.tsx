'use client'

import { Plus } from 'lucide-react'
import { addressText } from '@/components/customer/address-editor'
import { cn } from '@/lib/utils'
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
      <legend className="font-bold text-ironman-navy">{title}</legend>
      <div className="mt-2 grid gap-2 md:grid-cols-2">
        {addresses.map((address) => (
          <button
            key={address.id}
            type="button"
            aria-pressed={selectedId === address.id}
            onClick={() => onSelect(address.id)}
            className={cn(
              'focus-ring rounded-lg border p-3 text-left',
              selectedId === address.id ? 'border-ironman-red bg-ironman-red-50' : 'border-ironman-navy-100 bg-white'
            )}
          >
            <span className="block font-bold text-ironman-navy">{address.label}</span>
            <span className="mt-1 block text-sm text-gray-700">{addressText(address)}</span>
          </button>
        ))}
        {onAdd ? (
          <button
            type="button"
            onClick={onAdd}
            className="tap-target focus-ring flex items-center justify-center gap-2 rounded-lg border border-dashed border-ironman-navy-200 p-3 font-semibold text-ironman-navy"
          >
            <Plus className="h-5 w-5" aria-hidden />
            {addresses.length ? 'Another address' : 'Add your address'}
          </button>
        ) : null}
      </div>
    </fieldset>
  )
}
