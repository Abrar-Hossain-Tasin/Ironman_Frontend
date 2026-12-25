'use client'

import { useEffect, useState } from 'react'
import { Pencil, Star, Trash2 } from 'lucide-react'
import { toast } from '@/lib/toast'
import { AccountPanel } from '@/components/account/account-panel'
import { AddressEditor, addressBody, addressText } from '@/components/customer/address-editor'
import { apiFetch, ApiError } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import type { AddressResponse } from '@/types'

export function CustomerProfile() {
  const token = useAuthStore((state) => state.accessToken)
  const [addresses, setAddresses] = useState<AddressResponse[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  /** The one in the form, or "new". */
  const [editing, setEditing] = useState<AddressResponse | 'new' | null>(null)

  useEffect(() => {
    if (!token) return
    let cancelled = false
    apiFetch<AddressResponse[]>('/users/me/addresses', { token })
      .then((nextAddresses) => {
        if (!cancelled) setAddresses(nextAddresses)
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load addresses')
      })
    return () => {
      cancelled = true
    }
  }, [token])

  useEffect(() => {
    if (message) toast.success(message)
  }, [message])

  useEffect(() => {
    if (error) toast.error(error)
  }, [error])

  function flashMessage(text: string) {
    setMessage(text)
    setError(null)
    window.setTimeout(() => setMessage((current) => (current === text ? null : current)), 3500)
  }

  function saved(address: AddressResponse) {
    setAddresses((current) => {
      const next = current.some((row) => row.id === address.id)
        ? current.map((row) => (row.id === address.id ? address : row))
        : [...current, address]
      return address.defaultAddress ? next.map((row) => (row.id === address.id ? row : { ...row, defaultAddress: false })) : next
    })
  }

  async function deleteAddress(address: AddressResponse) {
    if (!token) return
    if (!window.confirm(`Delete address "${address.label}"?`)) return
    try {
      await apiFetch(`/users/me/addresses/${address.id}`, { method: 'DELETE', token })
      setAddresses((current) => current.filter((row) => row.id !== address.id))
      flashMessage('Address deleted')
    } catch (err) {
      setError(err instanceof ApiError ? err.detail || err.message : err instanceof Error ? err.message : 'Could not delete address')
    }
  }

  async function makeDefault(address: AddressResponse) {
    if (!token || address.defaultAddress) return
    try {
      const usual = await apiFetch<AddressResponse>(`/users/me/addresses/${address.id}`, {
        method: 'PUT',
        token,
        body: addressBody({ ...address, defaultAddress: true })
      })
      saved(usual)
      flashMessage(`${usual.label} is now the default address`)
    } catch (err) {
      setError(err instanceof ApiError ? err.detail || err.message : err instanceof Error ? err.message : 'Could not update default')
    }
  }

  return (
    <>
      <div className="grid gap-6 lg:grid-cols-2">
        <AccountPanel />

        <section className="rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-ironman-navy">Addresses</h2>
            <button
              type="button"
              onClick={() => setEditing('new')}
              className="tap-target rounded-lg bg-ironman-navy px-3 py-1.5 text-sm font-semibold text-white"
            >
              + Add address
            </button>
          </div>

          {addresses.length === 0 ? (
            <p className="mt-4 rounded-lg border border-dashed border-ironman-navy-100 bg-ironman-navy-50 p-6 text-center text-sm text-gray-600">
              You don&apos;t have any saved addresses yet. Add one so pickups and deliveries are smoother.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {addresses.map((address) => (
                <li key={address.id} className="rounded-lg border border-ironman-navy-100 bg-ironman-navy-50 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-ironman-navy">
                        {address.label}
                        {address.defaultAddress ? (
                          <span className="ml-2 rounded-full bg-ironman-red px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                            Default
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-1 text-sm text-gray-600">
                        {addressText(address)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {!address.defaultAddress ? (
                        <button
                          type="button"
                          onClick={() => makeDefault(address)}
                          className="focus-ring inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-ironman-navy hover:bg-white"
                        >
                          <Star className="h-3.5 w-3.5" aria-hidden /> Set default
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => setEditing(address)}
                        className="focus-ring inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-ironman-navy hover:bg-white"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteAddress(address)}
                        className="focus-ring inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-ironman-red hover:bg-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden /> Delete
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {editing ? (
        <AddressEditor
          address={editing === 'new' ? undefined : editing}
          first={!addresses.length}
          onSaved={saved}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </>
  )
}
