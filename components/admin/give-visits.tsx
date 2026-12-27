'use client'

import { useState, type FormEvent } from 'react'
import { Dialog, Field, inputStyle, ReasonField } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { agoText } from '@/lib/days'
import { useAction } from '@/lib/use-action'
import type { PlanResponse, StopResponse } from '@/types'

type GiveVisitsProps = {
  visits: StopResponse[]
  deliveryMen: PlanResponse['deliveryMen']
  /** What each of them has to do on this day already, by name. */
  visitsOf?: Record<string, number>
  onGiven: (message: string) => void
  onClose: () => void
}

/** His page asks for news twice a minute while he looks at it. After so long he has no internet, or the phone is in his pocket. */
const SILENT_AFTER = 20 * 60000

const visitCount = (count: number) => `${count} ${count === 1 ? 'visit' : 'visits'}`

/** One visit, or all of somebody who is ill. */
export function GiveVisits({ visits, deliveryMen, visitsOf, onGiven, onClose }: GiveVisitsProps) {
  const [manId, setManId] = useState('')
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()
  const before = [...new Set(visits.map((visit) => visit.deliveryMan).filter(Boolean))]
  const isFirstTime = before.length === 0
  const silent = deliveryMen.filter((man) => before.includes(man.name) && man.lastHeardFrom && Date.now() - new Date(man.lastHeardFrom).getTime() > SILENT_AFTER)

  function give(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch('/admin/stops/delivery-man', {
        method: 'PUT',
        body: { stopIds: visits.map((visit) => visit.id), deliveryManId: manId, reason: reason.trim() }
      })
      const man = deliveryMen.find((one) => one.id === manId)?.name
      const lost = before.filter((name) => name !== man)
      onGiven(
        `${man} has ${visits.length === 1 ? 'this visit' : visitCount(visits.length)} now.` +
          (lost.length ? ` ${lost.join(' and ')} ${lost.length === 1 ? 'does' : 'do'} not have ${visits.length === 1 ? 'it' : 'them'} any more.` : '')
      )
      onClose()
    })
  }

  return (
    <Dialog title={`Who does ${visits.length === 1 ? 'this visit' : `these ${visitCount(visits.length)}`}?`} save={busy ? 'Saving…' : 'Assign'} busy={busy} onSubmit={give} onClose={onClose}>
      {isFirstTime ? null : (
        <p className="text-sm text-muted">
          Now with {before.join(' and ')}. The visit goes from one list to the other at once.
        </p>
      )}
      {silent.map((man) => (
        <p key={man.id} className="note-warn text-sm font-bold">
          The phone of {man.name} was last heard from {agoText(man.lastHeardFrom ?? '')}. Please call first, maybe this visit has begun already.
        </p>
      ))}
      <Field label="Delivery man">
        <select className={inputStyle} value={manId} onChange={(event) => setManId(event.target.value)} required>
          <option value="">Choose</option>
          {deliveryMen.map((man) => (
            <option key={man.id} value={man.id}>
              {man.name}
              {visitsOf ? `, has ${visitCount(visitsOf[man.name] ?? 0)}` : ''}
            </option>
          ))}
        </select>
      </Field>
      <ReasonField
        value={reason}
        onChange={setReason}
        often={isFirstTime ? ['No regular delivery man here', 'His area', 'Has time for it', 'Closer to this area'] : ['Sick today', 'Too many visits', 'Closer to this area', 'Motorbike breakdown']}
        label="Reason (kept in the history)"
      />
    </Dialog>
  )
}
