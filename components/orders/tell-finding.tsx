'use client'

import { useState, type FormEvent } from 'react'
import { Dialog, Field, inputStyle, mainButton, plainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { useAction } from '@/lib/use-action'
import { localPhone } from '@/lib/utils'
import type { OrderResponse, PieceNote } from '@/types'

/** Something was found during the work. The office calls first, and only then the customer sees the photo and reads these words. */
export function TellFinding({ note, phone, onTold }: { note: PieceNote; phone: string | null; onTold?: (order: OrderResponse) => void }) {
  const [told, setTold] = useState<boolean | null>(null)
  const [words, setWords] = useState('')
  const { busy, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const order = await apiFetch<OrderResponse>(`/admin/pieces/${note.id}/told`, { method: 'POST', body: { told, words: words.trim() } })
      setTold(null)
      onTold?.(order)
    }, told ? 'Saved. The customer sees it now' : 'Saved')
  }

  return (
    <div className="mt-2 rounded-lg bg-yellow-50 p-3">
      <p className="font-semibold text-ironman-navy">{phone ? `Please call the customer: ${localPhone(phone)}` : 'Please talk to the customer.'}</p>
      <p>The customer does not see it yet.</p>
      {onTold ? (
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className={mainButton} aria-label={`I have called: ${note.clothing}`} onClick={() => setTold(true)}>
            I have called
          </button>
          <button type="button" className={plainButton} aria-label={`Nothing to tell: ${note.clothing}`} onClick={() => setTold(false)}>
            Nothing to tell
          </button>
        </div>
      ) : null}
      {told !== null ? (
        <Dialog title={told ? 'What did you tell the customer?' : 'Why is there nothing to tell?'} save={busy ? 'Saving…' : 'Save'} busy={busy || !words.trim()} onSubmit={save} onClose={() => setTold(null)}>
          <p className="text-gray-700">{told ? 'The customer reads these words on the page of the order and sees the photos of this piece.' : 'Only the office reads this.'}</p>
          <Field label={told ? 'In your words, for example: a small tear, we sew it for free' : 'Reason'}>
            <textarea className={inputStyle} rows={3} required maxLength={500} value={words} onChange={(event) => setWords(event.target.value)} />
          </Field>
        </Dialog>
      ) : null}
    </div>
  )
}
