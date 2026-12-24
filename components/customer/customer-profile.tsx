'use client'

import { FormEvent, useEffect, useState } from 'react'
import { Pencil, Star, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { AccountPanel } from '@/components/account/account-panel'
import { apiFetch, ApiError } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import type { AddressResponse } from '@/types'

type AddressDraft = {
  id?: string
  label: string
  addressLine1: string
  addressLine2: string
  area: string
  city: string
  postalCode: string
  defaultAddress: boolean
}

const emptyAddressDraft: AddressDraft = {
  label: 'Home',
  addressLine1: '',
  addressLine2: '',
  area: '',
  city: 'Dhaka',
  postalCode: '',
  defaultAddress: false
}

export function CustomerProfile() {
  const token = useAuthStore((state) => state.accessToken)
  const [addresses, setAddresses] = useState<AddressResponse[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [addressDraft, setAddressDraft] = useState<AddressDraft>(emptyAddressDraft)
  const [editorOpen, setEditorOpen] = useState(false)
  const [savingAddress, setSavingAddress] = useState(false)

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

  function openCreateAddress() {
    setAddressDraft({ ...emptyAddressDraft, defaultAddress: addresses.length === 0 })
    setEditorOpen(true)
    setError(null)
  }

  function openEditAddress(address: AddressResponse) {
    setAddressDraft({
      id: address.id,
      label: address.label,
      addressLine1: address.addressLine1,
      addressLine2: address.addressLine2 ?? '',
      area: address.area,
      city: address.city,
      postalCode: address.postalCode ?? '',
      defaultAddress: address.defaultAddress
    })
    setEditorOpen(true)
    setError(null)
  }

  async function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token) return
    if (!addressDraft.addressLine1.trim() || !addressDraft.area.trim() || !addressDraft.city.trim()) {
      setError('Address line, area, and city are required.')
      return
    }
    setSavingAddress(true)
    setError(null)
    const body = {
      label: addressDraft.label.trim() || 'Home',
      addressLine1: addressDraft.addressLine1.trim(),
      addressLine2: addressDraft.addressLine2.trim() || null,
      area: addressDraft.area.trim(),
      city: addressDraft.city.trim(),
      postalCode: addressDraft.postalCode.trim() || null,
      defaultAddress: addressDraft.defaultAddress
    }
    try {
      const saved = await apiFetch<AddressResponse>(
        addressDraft.id ? `/users/me/addresses/${addressDraft.id}` : '/users/me/addresses',
        { method: addressDraft.id ? 'PUT' : 'POST', token, body }
      )
      setAddresses((current) => {
        // If the saved address is now default, flip others to non-default in our local cache.
        const next = current.some((row) => row.id === saved.id)
          ? current.map((row) => (row.id === saved.id ? saved : row))
          : [...current, saved]
        return saved.defaultAddress
          ? next.map((row) => (row.id === saved.id ? row : { ...row, defaultAddress: false }))
          : next
      })
      setEditorOpen(false)
      flashMessage(addressDraft.id ? 'Address updated' : 'Address added')
    } catch (err) {
      setError(err instanceof ApiError ? err.detail || err.message : err instanceof Error ? err.message : 'Could not save address')
    } finally {
      setSavingAddress(false)
    }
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
      const saved = await apiFetch<AddressResponse>(`/users/me/addresses/${address.id}`, {
        method: 'PUT',
        token,
        body: {
          label: address.label,
          addressLine1: address.addressLine1,
          addressLine2: address.addressLine2 ?? null,
          area: address.area,
          city: address.city,
          postalCode: address.postalCode ?? null,
          defaultAddress: true
        }
      })
      setAddresses((current) =>
        current.map((row) =>
          row.id === saved.id ? saved : { ...row, defaultAddress: false }
        )
      )
      flashMessage(`${saved.label} is now the default address`)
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
              onClick={openCreateAddress}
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
                        {[address.addressLine1, address.addressLine2, address.area, address.city, address.postalCode]
                          .filter(Boolean)
                          .join(', ')}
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
                        onClick={() => openEditAddress(address)}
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

      {editorOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg overflow-hidden rounded-lg bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-ironman-navy-100 px-5 py-3">
              <h3 className="text-lg font-bold text-ironman-navy">
                {addressDraft.id ? 'Edit address' : 'Add address'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close"
                className="focus-ring rounded-full p-1 text-ironman-navy"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <form onSubmit={saveAddress} className="space-y-3 p-5">
              <label className="block">
                <span className="text-xs font-medium uppercase tracking-wide text-gray-500">Label</span>
                <input
                  className="tap-target mt-1 w-full rounded-lg border border-ironman-navy-100 bg-ironman-navy-50 px-3 py-2 focus-ring"
                  value={addressDraft.label}
                  onChange={(e) => setAddressDraft((d) => ({ ...d, label: e.target.value }))}
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium uppercase tracking-wide text-gray-500">Address line 1</span>
                <input
                  className="tap-target mt-1 w-full rounded-lg border border-ironman-navy-100 bg-ironman-navy-50 px-3 py-2 focus-ring"
                  value={addressDraft.addressLine1}
                  onChange={(e) => setAddressDraft((d) => ({ ...d, addressLine1: e.target.value }))}
                  required
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium uppercase tracking-wide text-gray-500">Address line 2 (optional)</span>
                <input
                  className="tap-target mt-1 w-full rounded-lg border border-ironman-navy-100 bg-ironman-navy-50 px-3 py-2 focus-ring"
                  value={addressDraft.addressLine2}
                  onChange={(e) => setAddressDraft((d) => ({ ...d, addressLine2: e.target.value }))}
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-gray-500">Area</span>
                  <input
                    className="tap-target mt-1 w-full rounded-lg border border-ironman-navy-100 bg-ironman-navy-50 px-3 py-2 focus-ring"
                    value={addressDraft.area}
                    onChange={(e) => setAddressDraft((d) => ({ ...d, area: e.target.value }))}
                    required
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium uppercase tracking-wide text-gray-500">City</span>
                  <input
                    className="tap-target mt-1 w-full rounded-lg border border-ironman-navy-100 bg-ironman-navy-50 px-3 py-2 focus-ring"
                    value={addressDraft.city}
                    onChange={(e) => setAddressDraft((d) => ({ ...d, city: e.target.value }))}
                    required
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-gray-500">Postal code</span>
                  <input
                    className="tap-target mt-1 w-full rounded-lg border border-ironman-navy-100 bg-ironman-navy-50 px-3 py-2 focus-ring"
                    value={addressDraft.postalCode}
                    onChange={(e) => setAddressDraft((d) => ({ ...d, postalCode: e.target.value }))}
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 text-sm text-ironman-navy">
                <input
                  type="checkbox"
                  checked={addressDraft.defaultAddress}
                  onChange={(e) => setAddressDraft((d) => ({ ...d, defaultAddress: e.target.checked }))}
                  className="h-4 w-4 accent-ironman-red"
                />
                Set as default address
              </label>
              <div className="flex items-center justify-end gap-2 border-t border-ironman-navy-100 pt-3">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="tap-target rounded-lg border border-ironman-navy-100 bg-white px-4 py-2 text-sm font-semibold text-ironman-navy"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAddress}
                  className="tap-target rounded-lg bg-ironman-red px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {savingAddress ? 'Saving…' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  )
}
