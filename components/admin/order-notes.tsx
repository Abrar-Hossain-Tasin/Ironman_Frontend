'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { inputStyle, plainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { momentText } from '@/lib/days'
import { useAction } from '@/lib/use-action'
import type { OrderNoteResponse } from '@/types'

/** What the office wants the next shift to know. Customers and delivery men never see it. */
export function OrderNotes({ orderId, canWrite }: { orderId: string; canWrite: boolean }) {
  const [notes, setNotes] = useState<OrderNoteResponse[]>([])
  const [text, setText] = useState('')
  const { busy, run } = useAction()
  const path = `/admin/orders/${orderId}/notes`

  useEffect(() => {
    apiFetch<OrderNoteResponse[]>(path).then(setNotes, () => {})
  }, [path])

  function add(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await apiFetch(path, { method: 'POST', body: { body: text.trim() } })
      setText('')
      setNotes(await apiFetch<OrderNoteResponse[]>(path))
    }, 'Note saved')
  }

  return (
    <section className="rounded-lg border border-ironman-navy-100 bg-white p-5 shadow-soft">
      <h2 className="font-bold text-ironman-navy">Notes of the office</h2>
      <ul className="mt-2 space-y-2 text-sm text-gray-700">
        {notes.map((note, index) => (
          <li key={index} className="rounded-lg bg-ironman-navy-50 px-3 py-2">
            <p className="whitespace-pre-line" translate="no">{note.body}</p>
            <p className="mt-1 text-xs text-gray-600">
              {note.writtenBy}, {momentText(note.createdAt)}
            </p>
          </li>
        ))}
      </ul>
      {canWrite ? (
        <form onSubmit={add} className="mt-3 flex flex-wrap items-end gap-2">
          <textarea aria-label="New note" className={`${inputStyle} min-h-16`} maxLength={1000} value={text} onChange={(event) => setText(event.target.value)} placeholder="For the next shift" required />
          <button type="submit" disabled={busy || !text.trim()} className={plainButton}>
            Save note
          </button>
        </form>
      ) : notes.length ? null : (
        <p className="mt-2 text-sm text-gray-600">No notes.</p>
      )}
    </section>
  )
}
