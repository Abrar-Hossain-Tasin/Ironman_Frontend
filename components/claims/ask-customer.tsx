'use client'

import { useState, type FormEvent } from 'react'
import { Dialog, ReasonField } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import type { IssueResponse } from '@/types/claims'

const PHOTO = 'Please add a photo of the damage.'
const WORTH = 'What did it cost, and how old is it?'

/** What is missing stands first. It goes out as an SMS too, so there is one question at a time. */
export function AskCustomer({ issue, onDone, onClose }: { issue: IssueResponse; onDone: () => void; onClose: () => void }) {
  const [text, setText] = useState('')
  const { busy, run } = useAction()
  const often = [...(issue.photos.length ? [] : [PHOTO]), ...(issue.piece && issue.customerPrice === null ? [WORTH] : []), 'Is this a second piece, or the same one?', 'When did you see it for the first time?']

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch(`/admin/issues/${issue.id}/question`, { method: 'POST', body: { text: text.trim() } })
      onDone()
    }, 'The customer has the question now')
  }

  return (
    <Dialog title={`Ask the customer: ${issue.piece ?? issue.orderNumber}`} save={busy ? 'Sending…' : 'Send the question'} busy={busy || !text.trim()} onSubmit={save} onClose={onClose}>
      <ReasonField label="Your question" value={text} onChange={setText} often={often} />
      <p className="text-sm text-muted">It goes out as an SMS too. The answer comes back to this page. The time until our answer does not change.</p>
    </Dialog>
  )
}
