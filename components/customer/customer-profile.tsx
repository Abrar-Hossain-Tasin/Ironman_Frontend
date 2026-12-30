'use client'

import { useEffect, useState } from 'react'
import { Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { ProfileCard, SignInCards } from '@/components/account/account-panel'
import { AddressEditor, addressBody, AddressWords } from '@/components/customer/address-editor'
import { plainButton } from '@/components/ui/form'
import { LoadError } from '@/components/ui/load-error'
import { Modal } from '@/components/ui/modal'
import { apiFetch } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import type { AddressResponse } from '@/types'

export function CustomerProfile() {
  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      <div className="space-y-6">
        <ProfileCard />
        <Addresses />
      </div>
      <div className="space-y-6">
        <SignInCards />
      </div>
    </div>
  )
}

function Addresses() {
  const [addresses, setAddresses] = useState<AddressResponse[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [asked, setAsked] = useState(0)
  const reload = () => setAsked((times) => times + 1)
  /** The one in the form, or "new". */
  const [editing, setEditing] = useState<AddressResponse | 'new' | null>(null)
  const [deleting, setDeleting] = useState<AddressResponse | null>(null)
  const { busy, run } = useAction()

  useEffect(() => {
    let old = false
    apiFetch<AddressResponse[]>('/users/me/addresses')
      .then((next) => {
        if (old) return
        setAddresses(next)
        setError(null)
      })
      .catch((err) => !old && setError(err instanceof Error ? err.message : 'The addresses could not be loaded.'))
    return () => {
      old = true
    }
  }, [asked])

  function saved(address: AddressResponse) {
    setAddresses((now) => {
      const all = now ?? []
      const next = all.some((one) => one.id === address.id) ? all.map((one) => (one.id === address.id ? address : one)) : [...all, address]
      return address.defaultAddress ? next.map((one) => (one.id === address.id ? one : { ...one, defaultAddress: false })) : next
    })
  }

  function remove(address: AddressResponse) {
    void run(async () => {
      await apiFetch(`/users/me/addresses/${address.id}`, { method: 'DELETE' })
      setAddresses((now) => now && now.filter((one) => one.id !== address.id))
      setDeleting(null)
    }, 'Address deleted')
  }

  function makeDefault(address: AddressResponse) {
    void run(async () => {
      saved(await apiFetch<AddressResponse>(`/users/me/addresses/${address.id}`, { method: 'PUT', body: addressBody({ ...address, defaultAddress: true }) }))
    }, 'Saved')
  }

  return (
    <section className="card p-5 sm:p-6" aria-label="Addresses">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="heading">Addresses</h2>
        {addresses ? (
          <button type="button" onClick={() => setEditing('new')} className={plainButton}>
            <Plus className="h-5 w-5" aria-hidden />
            Add address
          </button>
        ) : null}
      </div>
      {error ? <LoadError text={error} onRetry={reload} className="mt-4" /> : null}
      {addresses && !addresses.length ? <p className="mt-3 text-muted">You have not added an address yet. We need one to collect your clothes.</p> : null}
      <ul className="lines mt-2">
        {addresses?.map((address) => (
          <li key={address.id} className="py-3">
            <p className="flex flex-wrap items-center gap-2 font-bold">
              {address.label}
              {address.defaultAddress ? <span className="pill bg-good-soft text-good">Default address</span> : null}
            </p>
            <p className="mt-0.5 text-sm text-muted"><AddressWords address={address} /></p>
            <div className="mt-1 flex flex-wrap gap-x-5">
              <button type="button" aria-label={`Edit: ${address.label}`} onClick={() => setEditing(address)} className="btn-text">
                <Pencil className="h-4 w-4" aria-hidden />
                Edit
              </button>
              {address.defaultAddress ? null : (
                <button type="button" disabled={busy} aria-label={`Set as default: ${address.label}`} onClick={() => makeDefault(address)} className="btn-text">
                  <Star className="h-4 w-4" aria-hidden />
                  Set as default
                </button>
              )}
              <button type="button" aria-label={`Delete: ${address.label}`} onClick={() => setDeleting(address)} className="btn-text">
                <Trash2 className="h-4 w-4" aria-hidden />
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>

      {editing ? <AddressEditor address={editing === 'new' ? undefined : editing} first={!addresses?.length} onSaved={saved} onClose={() => setEditing(null)} /> : null}
      {deleting ? (
        <Modal title="Delete this address?" onClose={() => setDeleting(null)}>
          <p>
            <strong>{deleting.label}</strong>: <AddressWords address={deleting} />
          </p>
          <div className="mt-5 flex gap-3 sm:justify-end">
            <button type="button" onClick={() => setDeleting(null)} className={`${plainButton} flex-1 sm:flex-none`}>
              Cancel
            </button>
            <button type="button" disabled={busy} onClick={() => remove(deleting)} className="btn-main flex-1 sm:flex-none">
              Delete
            </button>
          </div>
        </Modal>
      ) : null}
    </section>
  )
}
