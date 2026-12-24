'use client'

import { useState, type FormEvent } from 'react'
import { Dialog, ReasonField } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { useAction } from '@/lib/use-action'

/** A refund or a credit that was written down wrong. It stays in the list with the reason. */
export function StrikeOut({ what, path, text, onDone, onClose }: { what: string; path: string; text: string; onDone: () => void; onClose: () => void }) {
  const [reason, setReason] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch(path, { method: 'PUT', body: { reason: reason.trim() } })
      onDone()
    }, 'Struck out')
  }

  return (
    <Dialog title={`Strike out: ${what}`} save={busy ? 'Saving…' : 'Strike it out'} busy={busy || !reason.trim()} onSubmit={save} onClose={onClose}>
      <p className="text-gray-700">{text}</p>
      <ReasonField label="What is wrong?" value={reason} onChange={setReason} often={['Wrong amount', 'Wrong order', 'Written down twice']} />
    </Dialog>
  )
}
