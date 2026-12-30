'use client'

import { useState, type FormEvent } from 'react'
import { Dialog, ReasonField } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import { formatBdt } from '@/lib/utils'
import type { CashMan, CashOfficeResponse } from '@/types/money'

/** Only the owner: a difference that nobody can explain goes off the name of the delivery man. */
export function TakeOff({ man, onDone, onClose }: { man: CashMan; onDone: (office: CashOfficeResponse) => void; onClose: () => void }) {
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => onDone(await apiFetch<CashOfficeResponse>(`/admin/cash/men/${man.id}/take-off`, { method: 'POST', body: { reason: reason.trim() } })), 'The amount has been cleared')
  }

  return (
    <Dialog title={`Clear ${formatBdt(Math.abs(man.before))} for ${man.name}?`} save={busy ? 'Saving…' : 'Clear it'} busy={busy || !reason.trim()} onSubmit={save} onClose={onClose}>
      <p>{man.before > 0 ? 'It is recorded as a shop expense under “Missing cash”. If the money is found later, record it as money from the owner.' : 'It was a surplus, so it stays with the shop, as extra cash without an explanation. If somebody only typed a wrong number, correct the count instead.'}</p>
      <ReasonField label="Reason (visible to the delivery man)" value={reason} onChange={setReason} often={['Cause not found', 'A mistake at the door']} />
    </Dialog>
  )
}
