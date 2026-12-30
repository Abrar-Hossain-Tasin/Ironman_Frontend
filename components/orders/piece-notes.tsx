'use client'

import { useState } from 'react'
import { TellFinding } from '@/components/orders/tell-finding'
import { PhotoRow } from '@/components/photos/photo-row'
import { mainButton, plainButton } from '@/components/ui/form'
import { apiFetch } from '@/lib/api'
import { deadlineText, momentText } from '@/lib/days'
import { isAsked } from '@/lib/orders'
import { markName } from '@/lib/shop'
import { useAction } from '@/lib/use-action'
import { localPhone } from '@/lib/utils'
import type { OrderResponse, PieceNote } from '@/types'

type PieceNotesProps = {
  order: OrderResponse
  forOffice?: boolean
  /** Without it nobody answers here. */
  onChanged?: (order: OrderResponse) => void
  /** For the customer the open questions stand first on the page, and the rest with the clothes. */
  only?: 'asked' | 'rest'
}

/** Photos from before the work, stains and questions. A question that waits for an answer stands first. */
export function PieceNotes({ order, forOffice = false, onChanged, only }: PieceNotesProps) {
  const { busy, run } = useAction()
  const [chosen, setChosen] = useState<{ id: string; yes: boolean } | null>(null)
  const isOpen = isAsked
  // What was not begun when the customer cancelled stands in the box of the cancelling already
  const isCancelled = Boolean(order.stopped?.agreedAt)
  const says = (note: PieceNote) => !isCancelled || note.photos.length + note.marks.length + note.notes.length + note.foundInWork.length + note.told.length > 0 || note.question
  const notes = order.pieceNotes.filter((note) => says(note) && (!only || isOpen(note) === (only === 'asked'))).sort((one, other) => Number(isOpen(other)) - Number(isOpen(one)))
  /** Something else is in work, and not only refused, missing or waiting for an answer too. */
  const othersGoOn = order.pieces - order.pieceNotes.filter((note) => note.refused || isOpen(note)).length - (order.missingPieces?.length ?? 0) > 0
  const canSplit = only !== 'asked' && order.canComeInTwo && onChanged
  if (notes.length === 0 && !canSplit) return null

  function answer(note: PieceNote, yes: boolean) {
    void run(async () => onChanged?.(await apiFetch<OrderResponse>(`/orders/${order.id}/questions/${note.question?.id}/answer`, { method: 'POST', body: { yes } })), forOffice ? 'Saved. The shop knows it now' : 'Thank you. The shop has been informed')
  }

  return (
    <div className="mt-4 space-y-3">
      <ul className="space-y-3">
        {notes.map((note) => (
          <li key={note.id} className={`text-sm ${isOpen(note) ? 'note-warn' : 'well px-4 py-3'}`}>
            <p>
              <strong>{note.clothing}</strong>, {note.service}
              {forOffice && note.tag ? `, tag ${note.tag}` : ''}
              {note.later ? <strong className="text-warn">. Will be returned later at no extra charge</strong> : ''}
            </p>
            {note.marks.length || note.notes.length ? (
              <p className="mt-1">Recorded before the work: {[...note.marks.filter((mark) => mark !== 'other').map((mark) => markName(mark).toLowerCase()), ...note.notes.map((text) => `“${text}”`)].join(', ')}</p>
            ) : null}
            {note.care === 'low_heat' || note.care === 'no_iron' ? <p className="mt-1">{note.care === 'no_iron' ? 'We will not iron this item.' : 'We will iron this item on low heat.'}</p> : null}
            {note.foundInWork.map((text) => (
              <p key={text} className="mt-1 font-bold text-bad">
                Found during the work: {text}.
              </p>
            ))}
            {note.told.map((told) => (
              <p key={told.at} className="mt-1 font-bold text-ironman-navy">
                {!told.customerTold ? 'Nothing to tell the customer' : forOffice ? 'The customer was told' : 'Found during the work'}: “{told.words}” {momentText(told.at)}
                {told.by ? `, ${told.by}` : ''}
              </p>
            ))}
            {note.toTell ? <TellFinding note={note} phone={order.customer.phone} onTold={onChanged} /> : null}
            {note.refused && !isCancelled ? <p className="mt-1 font-bold">We are unable to treat this item: {note.refused}. It will be returned untouched at no charge.</p> : null}
            {/* Above the question: who answers it wants to see the stain first */}
            {note.photos.length ? (
              <div className="mt-2">
                <PhotoRow photos={note.photos} of={note.clothing} />
              </div>
            ) : null}
            {note.question ? (
              <div className="mt-2">
                <p className="text-base font-bold">{note.question.question}</p>
                {note.question.answer ? (
                  <p>
                    {note.question.answer === 'yes' ? 'Yes, we will try it.' : note.question.answer === 'no' ? 'No. We will clean the item gently and leave the stain.' : 'We received no answer, so we are cleaning the item gently. The stain may remain.'}
                    {note.question.answeredAt ? ` ${momentText(note.question.answeredAt)}` : ''}
                  </p>
                ) : (
                  <>
                    <p className="mt-1">
                      {forOffice ? `The customer was asked. For an answer on the phone, call ${localPhone(order.customer.phone)}.` : othersGoOn ? 'This item is waiting for your answer. Work on the others continues.' : 'This item is waiting for your answer.'} If there is no answer by {deadlineText(note.question.dueAt)}, we will clean it gently and the stain may remain.
                    </p>
                    {onChanged && chosen?.id === note.id ? (
                      <div className="mt-3" role="alert">
                        <p className="text-base font-bold">{chosen.yes ? (forOffice ? 'The answer of the customer: Yes, please try.' : 'Your answer: Yes, please try.') : forOffice ? 'The answer of the customer: No, clean it gently.' : 'Your answer: No, clean it gently.'}</p>
                        <p>The work begins with it, so it cannot be changed later.</p>
                        <div className="mt-3 flex flex-wrap gap-3">
                          <button type="button" className={mainButton} disabled={busy} onClick={() => answer(note, chosen.yes)}>
                            Send this answer
                          </button>
                          <button type="button" className={plainButton} disabled={busy} onClick={() => setChosen(null)}>
                            Back
                          </button>
                        </div>
                      </div>
                    ) : onChanged ? (
                      <div className="mt-3 flex flex-wrap gap-3">
                        <button type="button" className={mainButton} aria-label={`${forOffice ? 'The customer says yes' : 'Yes, please try'}: ${note.clothing}`} onClick={() => setChosen({ id: note.id, yes: true })}>
                          {forOffice ? 'The customer says yes' : 'Yes, please try'}
                        </button>
                        <button type="button" className={plainButton} aria-label={`${forOffice ? 'The customer says no' : 'No, clean it gently'}: ${note.clothing}`} onClick={() => setChosen({ id: note.id, yes: false })}>
                          {forOffice ? 'The customer says no' : 'No, clean it gently'}
                        </button>
                      </div>
                    ) : null}
                  </>
                )}
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      {canSplit ? (
        <div className="well px-4 py-3 text-sm">
          <p>{forOffice ? 'Some items are finished, and others are delaying the order.' : 'Some of your items need more time.'} The finished items can be returned at the scheduled time, and the rest will follow. The second visit is free, and only the returned items are paid for at the door.</p>
          <button type="button" className={`${plainButton} mt-3`} disabled={busy} onClick={() => void run(async () => onChanged(await apiFetch<OrderResponse>(`/orders/${order.id}/rest-later`, { method: 'POST' })), 'The finished items will be returned first')}>
            Return the finished items first
          </button>
        </div>
      ) : null}
    </div>
  )
}
