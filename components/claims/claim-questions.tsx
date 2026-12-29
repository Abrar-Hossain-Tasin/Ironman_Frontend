'use client'

import { useState, type FormEvent } from 'react'
import { Field, inputStyle, mainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { momentText } from '@/lib/days'
import { useAction } from '@/lib/use-action'
import type { IssueResponse } from '@/types/claims'

/** What the office has asked about a report, and what the customer has said. */
export function ClaimQuestions({ issue }: { issue: IssueResponse }) {
  if (!issue.questions.length) return null
  return (
    <ul className="mt-3 space-y-2">
      {issue.questions.map((one) => (
        <li key={one.id} className={one.answer ? 'well px-4 py-3' : 'note-warn'}>
          <p className="text-sm">{one.askedBy ? `${one.askedBy} asked, ${momentText(one.askedAt)}:` : `We asked, ${momentText(one.askedAt)}:`}</p>
          <p className="typed">“{one.question}”</p>
          {one.answer ? (
            <>
              <p className="mt-1 text-sm">{one.askedBy ? `The customer, ${momentText(one.answeredAt ?? one.askedAt)}:` : `Your answer, ${momentText(one.answeredAt ?? one.askedAt)}:`}</p>
              <p className="typed font-bold">“{one.answer}”</p>
            </>
          ) : (
            <p className="mt-1 font-bold">No answer yet.</p>
          )}
        </li>
      ))}
    </ul>
  )
}

/** Below the report on the page of the order. The office uses it too, for somebody who answers on the phone. */
export function AnswerQuestion({ issue, forOffice, onChanged }: { issue: IssueResponse; forOffice: boolean; onChanged: (issue: IssueResponse) => void }) {
  const [text, setText] = useState('')
  const { busy, run } = useAction()

  function send(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onChanged(await apiFetch<IssueResponse>(`/orders/issues/${issue.id}/answer`, { method: 'PUT', body: { text: text.trim() } }))
      setText('')
    }, 'Your answer has been sent')
  }

  return (
    <form onSubmit={send} className="mt-3 space-y-3">
      <Field label={forOffice ? 'What the customer says' : 'Your answer'}>
        <textarea className={inputStyle} rows={2} required maxLength={500} value={text} onChange={(event) => setText(event.target.value)} />
      </Field>
      <button type="submit" className={mainButton} disabled={busy || !text.trim()}>
        {busy ? 'Sending…' : 'Send the answer'}
      </button>
    </form>
  )
}
