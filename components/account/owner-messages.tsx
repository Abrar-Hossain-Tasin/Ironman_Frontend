'use client'

import { useCallback, useEffect, useState } from 'react'
import { LoadError } from '@/components/ui/load-error'
import { PanelSkeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { apiFetch } from '@/lib/api'
import { useAuthStore } from '@/lib/auth-store'
import { useAction } from '@/lib/use-action'
import type { MessageKind, OwnerMessageChoice } from '@/types'

const groups: { name: string; kinds: Partial<Record<MessageKind, string>> }[] = [
  {
    name: 'Orders',
    kinds: {
      booked: 'New orders',
      new_time: 'A customer chooses a new time',
      cancelled: 'Cancelled before the pickup',
      stopped: 'The customer stops an order after the pickup',
      complaint: 'Customer reports'
    }
  },
  {
    name: 'At the door',
    kinds: {
      visits: 'Visits that cannot be kept, and days that are too full',
      nobody_home: 'Nobody was home',
      not_paid: 'Not paid at the door',
      count: 'Another count at the door',
      late_tap: 'A tap from a phone that came too late',
      no_place: 'No location from a delivery man'
    }
  },
  {
    name: 'In the shop',
    kinds: {
      pieces: 'Missing and found pieces, and another count in the shop',
      stain: 'Stains and what is found on a piece',
      bag: 'A bag is missing',
      ready: 'Orders that are ready'
    }
  },
  {
    name: 'Money',
    kinds: {
      payment: 'Corrected payments',
      to_check: 'bKash numbers to check',
      payment_not_found: 'bKash numbers that were not found',
      give_back: 'Money to give back',
      credit: 'Credits for customers',
      cash: 'Envelopes and missing cash',
      staff_pay: 'Pay of the staff'
    }
  }
]

/** Only for the owner. The office gets everything as before, and what nobody else gets comes to the owner in any case. */
export function OwnerMessages() {
  const isOwner = useAuthStore((state) => state.user?.role === 'owner')
  return isOwner ? <Choices /> : null
}

function Choices() {
  const [choices, setChoices] = useState<OwnerMessageChoice[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { busy, run } = useAction()

  const load = useCallback(async () => {
    try {
      setChoices(await apiFetch<OwnerMessageChoice[]>('/notifications/choices'))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The messages could not be loaded.')
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])

  const choose = (choice: OwnerMessageChoice) => void run(async () => setChoices(await apiFetch<OwnerMessageChoice[]>('/notifications/choices', { method: 'PUT', body: choice })), 'Saved')

  return (
    <section className="card p-5 sm:p-6" aria-label="Messages for you">
      <h2 className="heading">Messages for you</h2>
      <p className="mt-1 text-sm text-muted">Choose what reaches you. The office still gets everything. You always get what you have to decide, and what nobody else in the shop would get.</p>
      {error && !choices ? <LoadError text={error} onRetry={load} className="mt-3" /> : null}
      {!choices && !error ? <PanelSkeleton rows={3} /> : null}
      {choices
        ? groups.map(({ name, kinds }) => (
            <div key={name} role="group" aria-label={name} className="mt-5">
              <h3 className="font-bold text-muted">{name}</h3>
              <div className="mt-1 space-y-2">
                {choices.map(({ kind, wanted }) => {
                  const label = kinds[kind]
                  return label ? <Switch key={kind} label={label} on={wanted} disabled={busy} onChange={(on) => choose({ kind, wanted: on })} /> : null
                })}
              </div>
            </div>
          ))
        : null}
    </section>
  )
}
